import type { IOttState, OttCreateResult } from "@/ott/contracts/ott-state.contract.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Settings for creating a one-time password.
 */
export type OttCreateSettings = {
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
export type OttVerifySettings = {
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
export type IOtt = {
    /**
     * Creates a one-time password for the configured recipient and purpose.
     *
     * @param settings - Recipient and purpose to issue the code for.
     * @returns The generated code and when it expires.
     */
    create(settings: OttCreateSettings): Promise<OttCreateResult>;

    /**
     * Verifies a code against the one issued for the configured recipient and
     * purpose.
     *
     * @param settings - Recipient, purpose, and code to verify.
     * @returns An {@link IOttSuccessState} when the code matches. Otherwise
     * a failure state with the attempt counters.
     */
    verify(settings: OttVerifySettings): Promise<IOttState>;

    /**
     * Verifies a code against the one issued for the configured recipient and
     * purpose and throws when the code is rejected.
     *
     * @param settings - Recipient, purpose, and code to verify.
     * @returns An {@link IOttSuccessState} when the code matches.
     * @throws {OttVerifyMissingError} When no ott is stored for the recipient and purpose.
     * @throws {OttVerifyExpiredError} When the code has expired.
     * @throws {OttVerifyConsumedError} When the code was already consumed.
     * @throws {OttVerifyMaxAttemptError} When the failed attempt limit was reached.
     * @throws {OttVerifyMismatchError} When the code does not match.
     */
    verifyOrFail(settings: OttVerifySettings): Promise<void>;

    /**
     * Verifies a code like {@link IOtt.verifyOrFail} and runs `callback` when
     * the code is accepted.
     *
     * @typeParam TValue - The type returned by the callback.
     * @param settings - Recipient, purpose, and code to verify.
     * @param callback - Invocable that runs after the code is verified.
     * @returns The value returned by `callback`.
     * @throws {OttVerifyMissingError} When no ott is stored for the recipient and purpose.
     * @throws {OttVerifyExpiredError} When the code has expired.
     * @throws {OttVerifyConsumedError} When the code was already consumed.
     * @throws {OttVerifyMaxAttemptError} When the failed attempt limit was reached.
     * @throws {OttVerifyMismatchError} When the code does not match.
     */
    runOrFail<TValue>(
        settings: OttVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue>;
};
