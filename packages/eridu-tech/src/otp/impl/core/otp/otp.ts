import {
    OTP_STATE,
    OtpVerifyConsumedError,
    OtpVerifyExpiredError,
    OtpVerifyMaxAttemptError,
    OtpVerifyMismatchError,
    OtpVerifyMissingError,
} from "@/otp/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type {
    IOtp,
    IOtpAdapter,
    IOtpAdapterState,
    IOtpCodeGenerator,
    IOtpState,
    OtpCreateResult,
    OtpCreateSettings,
    OtpVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Base settings shared by otp implementations.
 */
export type OtpSettingsBase = {
    /**
     * Generates the plain codes and hashes them for storage and comparison.
     * The hash must be stable for the same code across app instances, for
     * example a keyed hash created with a shared secret.
     */
    codeGenerator: IOtpCodeGenerator;

    /**
     * How long an issued code stays valid.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(5);
     * ```
     */
    ttl?: ITimeSpan;

    /**
     * Default maximum number of failed verification attempts allowed per code.
     * Used when `maxAttempt` is omitted from {@link OtpCreateSettings}.
     *
     * @default 5
     */
    maxAttempt?: number;
};

/**
 * Configuration for the {@link Otp} class.
 * Extends {@link OtpSettingsBase | `OtpSettingsBase`} with a required adapter.
 */
export type OtpSettings = OtpSettingsBase & {
    /**
     * The adapter that persists one-time password records.
     */
    adapter: IOtpAdapter;
};

/**
 * Core implementation of the otp module.
 *
 * Issues codes through an {@link IOtpCodeGenerator | `IOtpCodeGenerator`} and
 * stores only the code hash. Codes are single use, expire after the configured TTL,
 * and are removed once the failed attempt limit is reached.
 */
export class Otp implements IOtp {
    static readonly #DEFAULT_TTL = TimeSpan.fromMinutes(5);
    static readonly #DEFAULT_MAX_ATTEMPT = 5;

    readonly #adapter: IOtpAdapter;
    readonly #codeGenerator: IOtpCodeGenerator;
    readonly #ttl: TimeSpan;
    readonly #maxAttempt: number;

    constructor(settings: OtpSettings) {
        const {
            adapter,
            codeGenerator,
            ttl = Otp.#DEFAULT_TTL,
            maxAttempt = Otp.#DEFAULT_MAX_ATTEMPT,
        } = settings;

        this.#adapter = adapter;
        this.#codeGenerator = codeGenerator;
        this.#ttl = TimeSpan.fromTimeSpan(ttl);
        this.#maxAttempt = maxAttempt;
    }

    async create(settings: OtpCreateSettings): Promise<OtpCreateResult> {
        const { recipient, purpose, maxAttempt = this.#maxAttempt } = settings;
        const code = await this.#codeGenerator.generate();
        const ttl = TimeSpan.fromTimeSpan(this.#ttl);

        await this.#adapter.create({
            recipient,
            purpose,
            codeHash: await this.#codeGenerator.hash(code),
            maxAttempt,
            expiresAt: ttl.toEndDate(),
        });

        return { code, ttl };
    }

    static #toOtpState(
        state: IOtpAdapterState | null,
        recipient: string,
        purpose: string,
        defaultMaxAttempt: number,
    ): IOtpState {
        if (state === null) {
            return {
                type: OTP_STATE.MISSING,
                recipient,
                purpose,
            };
        }

        const attempts = state.attempts ?? 0;
        const maxAttempt = state.maxAttempt ?? defaultMaxAttempt;
        const expiresAt = state.expiresAt;

        if (expiresAt !== undefined && expiresAt.getTime() <= Date.now()) {
            return {
                type: OTP_STATE.EXPIRED,
                recipient,
                purpose,
                attempts,
                maxAttempt,
                expiresAt,
            };
        }

        if (state.consumed) {
            return {
                type: OTP_STATE.SUCCESS,
            };
        }

        if (attempts >= maxAttempt) {
            return {
                type: OTP_STATE.MAX_ATTEMPT,
                recipient,
                purpose,
                attempts,
                maxAttempt,
            };
        }

        return {
            type: OTP_STATE.MISMATCH,
            recipient,
            purpose,
            attempts,
            maxAttempt,
        };
    }

    async verify(settings: OtpVerifySettings): Promise<IOtpState> {
        const { recipient, purpose, code } = settings;
        const state = await this.#adapter.verify({
            recipient,
            purpose,
            codeHash: await this.#codeGenerator.hash(code),
        });

        return Otp.#toOtpState(state, recipient, purpose, this.#maxAttempt);
    }

    static #throwOnVerifyFailure(result: IOtpState): void {
        if (result.type === OTP_STATE.MISSING) {
            throw OtpVerifyMissingError.create(result.recipient, result.purpose);
        }
        if (result.type === OTP_STATE.EXPIRED) {
            throw OtpVerifyExpiredError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
                result.expiresAt,
            );
        }
        if (result.type === OTP_STATE.CONSUMED) {
            throw OtpVerifyConsumedError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
        if (result.type === OTP_STATE.MAX_ATTEMPT) {
            throw OtpVerifyMaxAttemptError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
        if (result.type === OTP_STATE.MISMATCH) {
            throw OtpVerifyMismatchError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
    }

    async verifyOrFail(settings: OtpVerifySettings): Promise<void> {
        Otp.#throwOnVerifyFailure(await this.verify(settings));
    }

    /**
     * Verifies a code like {@link Otp.verifyOrFail} and runs `callback` when the
     * code is accepted.
     */
    async runOrFail<TValue>(
        settings: OtpVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        await this.verifyOrFail(settings);
        return callback();
    }
}
