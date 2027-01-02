import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 * Result of creating a one-time password.
 */
export type OtpCreateResult = {
    /**
     * Plain code to deliver to the recipient.
     */
    code: string;

    /**
     * When the code expires.
     */
    ttl: TimeSpan;
};

/**
 * Enumeration of one-time password operational states.
 * Represents the possible status conditions a one-time password can have at any point in time.
 */
export const OTP_STATE = {
    /**
     * Code matched the stored code and the verification succeeded.
     */
    SUCCESS: "SUCCESS",

    /**
     * No code is stored for the recipient and purpose.
     */
    MISSING: "MISSING",

    /**
     * Stored code is past its expiry time and can no longer be verified.
     */
    EXPIRED: "EXPIRED",

    /**
     * Stored code was already consumed by an earlier successful verification.
     */
    CONSUMED: "CONSUMED",

    /**
     * Stored code reached the maximum number of failed verification attempts.
     */
    MAX_ATTEMPT: "MAX_ATTEMPT",

    /**
     * Verified code does not match the stored code.
     */
    MISMATCH: "MISMATCH",
} as const;

/**
 * Union type of one-time password state literals.
 * Represents the valid string values that indicate a one-time password's current status.
 */
export type OtpStateLiterals = (typeof OTP_STATE)[keyof typeof OTP_STATE];

/**
 * Represents a one-time password that matched the stored code.
 */
export type IOtpSuccessState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["SUCCESS"];
};

/**
 * Represents a one-time password that has no stored code for the recipient and purpose.
 */
export type IOtpMissingState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["MISSING"];

    /**
     * Recipient the code was issued to.
     */
    readonly recipient: string;

    /**
     * Purpose the code was issued for.
     */
    readonly purpose: string;
};

/**
 * Represents a one-time password that is past its expiry time.
 */
export type IOtpExpiredState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["EXPIRED"];

    /**
     * Recipient the code was issued to.
     */
    readonly recipient: string;

    /**
     * Purpose the code was issued for.
     */
    readonly purpose: string;

    /**
     * Verification attempts that failed.
     */
    readonly attempts: number;

    /**
     * Maximum number of failed attempts allowed.
     */
    readonly maxAttempt: number;

    /**
     * When the code expired.
     */
    readonly expiresAt: Date;
};

/**
 * Represents a one-time password that was already consumed by a successful verification.
 */
export type IOtpConsumedState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["CONSUMED"];

    /**
     * Recipient the code was issued to.
     */
    readonly recipient: string;

    /**
     * Purpose the code was issued for.
     */
    readonly purpose: string;

    /**
     * Verification attempts that failed.
     */
    readonly attempts: number;

    /**
     * Maximum number of failed attempts allowed.
     */
    readonly maxAttempt: number;
};

/**
 * Represents a one-time password that reached the maximum number of failed verification attempts.
 */
export type IOtpMaxAttemptState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["MAX_ATTEMPT"];

    /**
     * Recipient the code was issued to.
     */
    readonly recipient: string;

    /**
     * Purpose the code was issued for.
     */
    readonly purpose: string;

    /**
     * Verification attempts that failed.
     */
    readonly attempts: number;

    /**
     * Maximum number of failed attempts allowed.
     */
    readonly maxAttempt: number;
};

/**
 * Represents a one-time password whose verified code does not match the stored code.
 */
export type IOtpMismatchState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof OTP_STATE)["MISMATCH"];

    /**
     * Recipient the code was issued to.
     */
    readonly recipient: string;

    /**
     * Purpose the code was issued for.
     */
    readonly purpose: string;

    /**
     * Verification attempts that failed.
     */
    readonly attempts: number;

    /**
     * Maximum number of failed attempts allowed.
     */
    readonly maxAttempt: number;
};

/**
 * Union type representing any possible one-time password state.
 * Discriminated union using the `type` field to determine which specific state it is.
 * Use type guards or switch statements on the `type` field to narrow to specific states.
 */
export type IOtpState =
    | IOtpSuccessState
    | IOtpMissingState
    | IOtpExpiredState
    | IOtpConsumedState
    | IOtpMaxAttemptState
    | IOtpMismatchState;
