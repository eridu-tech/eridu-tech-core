import type { IOtpState, OtpCreateResult } from "@/otp/contracts/otp-state.contract.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Settings for creating a one-time password.
 */
export type OtpCreateSettings = {
    /**
     * Recipient the code is issued to.
     */
    recipient: string;

    /**
     * Purpose the code is issued for.
     */
    purpose: string;

    /**
     * Maximum number of failed verification attempts allowed for the code.
     * When omitted the implementation default is used.
     */
    maxAttempt?: number;
};

/**
 * Settings for verifying a one-time password.
 */
export type OtpVerifySettings = {
    /**
     * Recipient the code was issued to.
     */
    recipient: string;

    /**
     * Purpose the code was issued for.
     */
    purpose: string;

    /**
     * Code to verify.
     */
    code: string;
};

/**
 * Contract for issuing and verifying one-time passwords.
 */
export type IOtp = {
    /**
     * Creates a one-time password for the configured recipient and purpose.
     *
     * @param settings - Recipient and purpose to issue the code for.
     * @returns The generated code and when it expires.
     */
    create(settings: OtpCreateSettings): Promise<OtpCreateResult>;

    /**
     * Verifies a code against the one issued for the configured recipient and
     * purpose.
     *
     * @param settings - Recipient, purpose, and code to verify.
     * @returns An {@link IOtpSuccessState} when the code matches. Otherwise
     * a failure state with the attempt counters.
     */
    verify(settings: OtpVerifySettings): Promise<IOtpState>;

    /**
     * Verifies a code against the one issued for the configured recipient and
     * purpose and throws when the code is rejected.
     *
     * @param settings - Recipient, purpose, and code to verify.
     * @returns An {@link IOtpSuccessState} when the code matches.
     * @throws {OtpVerifyMissingError} When no otp is stored for the recipient and purpose.
     * @throws {OtpVerifyExpiredError} When the code has expired.
     * @throws {OtpVerifyConsumedError} When the code was already consumed.
     * @throws {OtpVerifyMaxAttemptError} When the failed attempt limit was reached.
     * @throws {OtpVerifyMismatchError} When the code does not match.
     */
    verifyOrFail(settings: OtpVerifySettings): Promise<void>;

    /**
     * Verifies a code like {@link IOtp.verifyOrFail} and runs `callback` when
     * the code is accepted.
     *
     * @typeParam TValue - The type returned by the callback.
     * @param settings - Recipient, purpose, and code to verify.
     * @param callback - Invocable that runs after the code is verified.
     * @returns The value returned by `callback`.
     * @throws {OtpVerifyMissingError} When no otp is stored for the recipient and purpose.
     * @throws {OtpVerifyExpiredError} When the code has expired.
     * @throws {OtpVerifyConsumedError} When the code was already consumed.
     * @throws {OtpVerifyMaxAttemptError} When the failed attempt limit was reached.
     * @throws {OtpVerifyMismatchError} When the code does not match.
     */
    runOrFail<TValue>(
        settings: OtpVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue>;
};
