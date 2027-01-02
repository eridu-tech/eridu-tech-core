import {
    OTT_STATE,
    OttVerifyConsumedError,
    OttVerifyExpiredError,
    OttVerifyMaxAttemptError,
    OttVerifyMismatchError,
    OttVerifyMissingError,
} from "@/ott/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type {
    IOtt,
    IOttAdapter,
    IOttAdapterState,
    IOttCodeGenerator,
    IOttState,
    OttCreateResult,
    OttCreateSettings,
    OttVerifySettings,
} from "@/ott/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Base settings shared by ott implementations.
 */
export type OttSettingsBase = {
    /**
     * Generates the plain codes and hashes them for storage and comparison.
     * The hash must be stable for the same code across app instances, for
     * example a keyed hash created with a shared secret.
     */
    codeGenerator: IOttCodeGenerator;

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
     * Used when `maxAttempt` is omitted from {@link OttCreateSettings}.
     *
     * @default 5
     */
    maxAttempt?: number;
};

/**
 * Configuration for the {@link Ott} class.
 * Extends {@link OttSettingsBase | `OttSettingsBase`} with a required adapter.
 */
export type OttSettings = OttSettingsBase & {
    /**
     * The adapter that persists one-time password records.
     */
    adapter: IOttAdapter;
};

/**
 * Core implementation of the ott module.
 *
 * Issues codes through an {@link IOttCodeGenerator | `IOttCodeGenerator`} and
 * stores only the code hash. Codes are single use, expire after the configured TTL,
 * and are removed once the failed attempt limit is reached.
 */
export class Ott implements IOtt {
    static readonly #DEFAULT_TTL = TimeSpan.fromMinutes(5);
    static readonly #DEFAULT_MAX_ATTEMPT = 5;

    readonly #adapter: IOttAdapter;
    readonly #codeGenerator: IOttCodeGenerator;
    readonly #ttl: TimeSpan;
    readonly #maxAttempt: number;

    constructor(settings: OttSettings) {
        const {
            adapter,
            codeGenerator,
            ttl = Ott.#DEFAULT_TTL,
            maxAttempt = Ott.#DEFAULT_MAX_ATTEMPT,
        } = settings;

        this.#adapter = adapter;
        this.#codeGenerator = codeGenerator;
        this.#ttl = TimeSpan.fromTimeSpan(ttl);
        this.#maxAttempt = maxAttempt;
    }

    async create(settings: OttCreateSettings): Promise<OttCreateResult> {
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

    static #toOttState(
        state: IOttAdapterState | null,
        recipient: string,
        purpose: string,
        defaultMaxAttempt: number,
    ): IOttState {
        if (state === null) {
            return {
                type: OTT_STATE.MISSING,
                recipient,
                purpose,
            };
        }

        const attempts = state.attempts ?? 0;
        const maxAttempt = state.maxAttempt ?? defaultMaxAttempt;
        const expiresAt = state.expiresAt;

        if (expiresAt !== undefined && expiresAt.getTime() <= Date.now()) {
            return {
                type: OTT_STATE.EXPIRED,
                recipient,
                purpose,
                attempts,
                maxAttempt,
                expiresAt,
            };
        }

        if (state.consumed) {
            return {
                type: OTT_STATE.SUCCESS,
            };
        }

        if (attempts >= maxAttempt) {
            return {
                type: OTT_STATE.MAX_ATTEMPT,
                recipient,
                purpose,
                attempts,
                maxAttempt,
            };
        }

        return {
            type: OTT_STATE.MISMATCH,
            recipient,
            purpose,
            attempts,
            maxAttempt,
        };
    }

    async verify(settings: OttVerifySettings): Promise<IOttState> {
        const { recipient, purpose, code } = settings;
        const state = await this.#adapter.verify({
            recipient,
            purpose,
            codeHash: await this.#codeGenerator.hash(code),
        });

        return Ott.#toOttState(state, recipient, purpose, this.#maxAttempt);
    }

    static #throwOnVerifyFailure(result: IOttState): void {
        if (result.type === OTT_STATE.MISSING) {
            throw OttVerifyMissingError.create(result.recipient, result.purpose);
        }
        if (result.type === OTT_STATE.EXPIRED) {
            throw OttVerifyExpiredError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
                result.expiresAt,
            );
        }
        if (result.type === OTT_STATE.CONSUMED) {
            throw OttVerifyConsumedError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
        if (result.type === OTT_STATE.MAX_ATTEMPT) {
            throw OttVerifyMaxAttemptError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
        if (result.type === OTT_STATE.MISMATCH) {
            throw OttVerifyMismatchError.create(
                result.recipient,
                result.purpose,
                result.attempts,
                result.maxAttempt,
            );
        }
    }

    async verifyOrFail(settings: OttVerifySettings): Promise<void> {
        Ott.#throwOnVerifyFailure(await this.verify(settings));
    }

    /**
     * Verifies a code like {@link Ott.verifyOrFail} and runs `callback` when the
     * code is accepted.
     */
    async runOrFail<TValue>(
        settings: OttVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        await this.verifyOrFail(settings);
        return callback();
    }
}
