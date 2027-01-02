/**
 * Error thrown when no one-time password is stored for the recipient and
 * purpose.
 * The recipient and purpose are exposed through `recipient` and `purpose`.
 */
export class OttVerifyMissingError extends Error {
    /**
     * Creates the error from the failed verification.
     *
     * @param recipient - Recipient the code was issued to.
     * @param purpose - Purpose the code was issued for.
     * @param cause - Optional underlying error.
     */
    static create(recipient: string, purpose: string, cause?: unknown): OttVerifyMissingError {
        return new OttVerifyMissingError(recipient, purpose, "One-time password is missing", cause);
    }

    /**
     * Note: Do not instantiate `OttVerifyMissingError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(
        /**
         * Recipient the code was issued to.
         */
        readonly recipient: string,
        /**
         * Purpose the code was issued for.
         */
        readonly purpose: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = OttVerifyMissingError.name;
    }
}

/**
 * Error thrown when the one-time password has expired.
 * The recipient and purpose are exposed through `recipient` and `purpose`.
 * The failed attempt counters are exposed through `attempt` and `maxAttempt`,
 * and the expiry time is exposed through `expiresAt`.
 */
export class OttVerifyExpiredError extends Error {
    /**
     * Creates the error from the failed verification.
     *
     * @param recipient - Recipient the code was issued to.
     * @param purpose - Purpose the code was issued for.
     * @param attempt - Verification attempt number that failed.
     * @param maxAttempt - Maximum number of failed attempts allowed.
     * @param expiresAt - When the code expired.
     * @param cause - Optional underlying error.
     */
    static create(
        recipient: string,
        purpose: string,
        attempt: number,
        maxAttempt: number,
        expiresAt: Date,
        cause?: unknown,
    ): OttVerifyExpiredError {
        return new OttVerifyExpiredError(
            recipient,
            purpose,
            attempt,
            maxAttempt,
            expiresAt,
            "One-time password expired",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `OttVerifyExpiredError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(
        /**
         * Recipient the code was issued to.
         */
        readonly recipient: string,
        /**
         * Purpose the code was issued for.
         */
        readonly purpose: string,
        /**
         * Verification attempt number that failed.
         */
        readonly attempt: number,
        /**
         * Maximum number of failed attempts allowed.
         */
        readonly maxAttempt: number,
        /**
         * When the code expired.
         */
        readonly expiresAt: Date,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = OttVerifyExpiredError.name;
    }
}

/**
 * Error thrown when the one-time password was already consumed by a successful
 * verification.
 * The recipient and purpose are exposed through `recipient` and `purpose`.
 * The failed attempt counters are exposed through `attempt` and `maxAttempt`.
 */
export class OttVerifyConsumedError extends Error {
    /**
     * Creates the error from the failed verification.
     *
     * @param recipient - Recipient the code was issued to.
     * @param purpose - Purpose the code was issued for.
     * @param attempt - Verification attempt number that failed.
     * @param maxAttempt - Maximum number of failed attempts allowed.
     * @param cause - Optional underlying error.
     */
    static create(
        recipient: string,
        purpose: string,
        attempt: number,
        maxAttempt: number,
        cause?: unknown,
    ): OttVerifyConsumedError {
        return new OttVerifyConsumedError(
            recipient,
            purpose,
            attempt,
            maxAttempt,
            "One-time password was already consumed",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `OttVerifyConsumedError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(
        /**
         * Recipient the code was issued to.
         */
        readonly recipient: string,
        /**
         * Purpose the code was issued for.
         */
        readonly purpose: string,
        /**
         * Verification attempt number that failed.
         */
        readonly attempt: number,
        /**
         * Maximum number of failed attempts allowed.
         */
        readonly maxAttempt: number,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = OttVerifyConsumedError.name;
    }
}

/**
 * Error thrown when the one-time password reached the maximum number of failed
 * verification attempts.
 * The recipient and purpose are exposed through `recipient` and `purpose`.
 * The failed attempt counters are exposed through `attempt` and `maxAttempt`.
 */
export class OttVerifyMaxAttemptError extends Error {
    /**
     * Creates the error from the failed verification.
     *
     * @param recipient - Recipient the code was issued to.
     * @param purpose - Purpose the code was issued for.
     * @param attempt - Verification attempt number that failed.
     * @param maxAttempt - Maximum number of failed attempts allowed.
     * @param cause - Optional underlying error.
     */
    static create(
        recipient: string,
        purpose: string,
        attempt: number,
        maxAttempt: number,
        cause?: unknown,
    ): OttVerifyMaxAttemptError {
        return new OttVerifyMaxAttemptError(
            recipient,
            purpose,
            attempt,
            maxAttempt,
            "One-time password reached the maximum number of failed attempts",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `OttVerifyMaxAttemptError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(
        /**
         * Recipient the code was issued to.
         */
        readonly recipient: string,
        /**
         * Purpose the code was issued for.
         */
        readonly purpose: string,
        /**
         * Verification attempt number that failed.
         */
        readonly attempt: number,
        /**
         * Maximum number of failed attempts allowed.
         */
        readonly maxAttempt: number,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = OttVerifyMaxAttemptError.name;
    }
}

/**
 * Error thrown when the verified code does not match the issued code.
 * The recipient and purpose are exposed through `recipient` and `purpose`.
 * The failed attempt counters are exposed through `attempt` and `maxAttempt`.
 */
export class OttVerifyMismatchError extends Error {
    /**
     * Creates the error from the failed verification.
     *
     * @param recipient - Recipient the code was issued to.
     * @param purpose - Purpose the code was issued for.
     * @param attempt - Verification attempt number that failed.
     * @param maxAttempt - Maximum number of failed attempts allowed.
     * @param cause - Optional underlying error.
     */
    static create(
        recipient: string,
        purpose: string,
        attempt: number,
        maxAttempt: number,
        cause?: unknown,
    ): OttVerifyMismatchError {
        return new OttVerifyMismatchError(
            recipient,
            purpose,
            attempt,
            maxAttempt,
            "One-time password code does not match",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `OttVerifyMismatchError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(
        /**
         * Recipient the code was issued to.
         */
        readonly recipient: string,
        /**
         * Purpose the code was issued for.
         */
        readonly purpose: string,
        /**
         * Verification attempt number that failed.
         */
        readonly attempt: number,
        /**
         * Maximum number of failed attempts allowed.
         */
        readonly maxAttempt: number,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = OttVerifyMismatchError.name;
    }
}
