import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 * Enumeration of lock operational states.
 * Represents the possible status conditions a lock can have at any point in time.
 */
export const LOCK_STATE = {
    /**
     * Lock has expired and is no longer held by any owner.
     * The lock can be acquired by a new requester.
     */
    EXPIRED: "EXPIRED",

    /**
     * Lock is currently held by another owner and cannot be acquired.
     * Must wait for the owner to release it or for it to expire.
     */
    UNAVAILABLE: "UNAVAILABLE",

    /**
     * Lock is currently held by the requesting owner.
     * The owner has exclusive access to the protected resource.
     */
    ACQUIRED: "ACQUIRED",
} as const;

/**
 * Union type of lock state literals.
 * Represents the valid string values that indicate a lock's current status.
 */
export type LockStateLiterals = (typeof LOCK_STATE)[keyof typeof LOCK_STATE];

/**
 * Represents a lock that has expired and is no longer held.
 * In this state, any requester can acquire the lock.
 */
export type ILockExpiredState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof LOCK_STATE)["EXPIRED"];
};

/**
 * Represents a lock that is currently held by a different owner.
 * The requesting entity cannot acquire this lock until the owner releases it or it expires.
 */
export type ILockUnavailableState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof LOCK_STATE)["UNAVAILABLE"];

    /**
     * The unique identifier of the entity currently holding the lock.
     */
    readonly owner: string;
};

/**
 * Represents a lock that is currently held by the requesting owner.
 * The owner has exclusive access to the protected resource for the duration of the remaining time.
 */
export type ILockAcquiredState = {
    /**
     * The state type indicator.
     */
    readonly type: (typeof LOCK_STATE)["ACQUIRED"];

    /**
     * The time remaining before the lock expires.
     * null indicates an indefinite lock with no expiration time.
     */
    readonly remainingTime: TimeSpan | null;
};

/**
 * Union type representing any possible lock state.
 * Discriminated union using the `type` field to determine which specific state it is.
 * Use type guards or switch statements on the `type` field to narrow to specific states.
 */
export type ILockState = ILockUnavailableState | ILockAcquiredState | ILockExpiredState;
