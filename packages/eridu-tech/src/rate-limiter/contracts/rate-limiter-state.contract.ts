import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 * Rate limiter state discriminators.
 *
 * - BLOCKED: attempts are rejected until the block ends
 * - ALLOWED: attempts are within the limit
 * - EXPIRED: nothing is stored, so a fresh quota applies
 */
export const RATE_LIMITER_STATE = {
    BLOCKED: "BLOCKED",
    ALLOWED: "ALLOWED",
    EXPIRED: "EXPIRED",
} as const;

/**
 * Union of the {@link RATE_LIMITER_STATE | `RATE_LIMITER_STATE`} values.
 */
export type RateLimiterStateLiterals = (typeof RATE_LIMITER_STATE)[keyof typeof RATE_LIMITER_STATE];

/**
 * A rate limiter with no stored state, e.g. before the first attempt or after expiry.
 */
export type RateLimiterExpiredState = {
    /**
     * Discriminator for the `EXPIRED` state.
     */
    readonly type: (typeof RATE_LIMITER_STATE)["EXPIRED"];
};

/**
 * A rate limiter that is still allowing attempts.
 */
export type RateLimiterAllowedState = {
    /**
     * Discriminator for the `ALLOWED` state.
     */
    readonly type: (typeof RATE_LIMITER_STATE)["ALLOWED"];

    /**
     * Attempts recorded in the current window.
     */
    readonly usedAttempts: number;

    /**
     * Attempts left before blocking (`limit - usedAttempts`).
     */
    readonly remainingAttempts: number;

    /**
     * Maximum attempts allowed per window.
     */
    readonly limit: number;

    /**
     * Time left until the current window resets.
     */
    readonly resetAfter: TimeSpan;
};

/**
 * A rate limiter that is rejecting attempts.
 */
export type RateLimiterBlockedState = {
    /**
     * Discriminator for the `BLOCKED` state.
     */
    readonly type: (typeof RATE_LIMITER_STATE)["BLOCKED"];

    /**
     * Maximum attempts allowed per window; the threshold that was exceeded.
     */
    readonly limit: number;

    /**
     * Attempts recorded, including those over the limit.
     */
    readonly totalAttempts: number;

    /**
     * Attempts over the limit (`totalAttempts - limit`).
     */
    readonly exceedAttempts: number;

    /**
     * Time left until attempts are allowed again.
     */
    readonly retryAfter: TimeSpan;
};

/**
 * Any rate limiter state, discriminated by `type`.
 */
export type RateLimiterState =
    | RateLimiterExpiredState
    | RateLimiterBlockedState
    | RateLimiterAllowedState;
