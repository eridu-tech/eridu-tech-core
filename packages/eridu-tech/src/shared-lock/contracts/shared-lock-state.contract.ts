import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 *
 *
 */
export const SHARED_LOCK_WRITER_STATE = {
    WRITER_UNAVAILABLE: "WRITER_UNAVAILABLE",
    WRITER_ACQUIRED: "WRITER_ACQUIRED",
} as const;

/**
 * Union of every literal state tag used by writer lock states.
 */
export type SharedLockWriterStateLiterals =
    (typeof SHARED_LOCK_WRITER_STATE)[keyof typeof SHARED_LOCK_WRITER_STATE];

/**
 *
 *
 */
export const SHARED_LOCK_READER_STATE = {
    READER_LIMIT_REACHED: "READER_LIMIT_REACHED",
    READER_ACQUIRED: "READER_ACQUIRED",
    READER_UNACQUIRED: "READER_UNACQUIRED",
} as const;

/**
 * Union of every literal state tag used by reader semaphore states.
 */
export type SharedLockReaderStateLiterals =
    (typeof SHARED_LOCK_READER_STATE)[keyof typeof SHARED_LOCK_READER_STATE];

/**
 *
 *
 */
export const SHARED_LOCK_STATE = {
    EXPIRED: "EXPIRED",
    ...SHARED_LOCK_WRITER_STATE,
    ...SHARED_LOCK_READER_STATE,
} as const;

/**
 * Union of every literal state tag used by shared lock states.
 */
export type SharedLockState = (typeof SHARED_LOCK_STATE)[keyof typeof SHARED_LOCK_STATE];

/**
 * State returned when the shared lock does not exist, has expired, or has been fully released.
 */
export type ISharedLockExpiredState = {
    /**
     * State tag for an expired or missing shared lock.
     */
    readonly type: (typeof SHARED_LOCK_STATE)["EXPIRED"];
};

/**
 * State returned when the writer lock is held by a different shared lock instance.
 */
export type ISharedLockWriterUnavailableState = {
    /**
     * State tag for a writer lock held by another owner.
     */
    readonly type: (typeof SHARED_LOCK_WRITER_STATE)["WRITER_UNAVAILABLE"];

    /**
     * The `id` of the shared lock instance that holds the writer lock.
     */
    readonly owner: string;
};

/**
 * State returned when this shared lock instance holds the writer lock.
 */
export type ISharedLockWriterAcquiredState = {
    /**
     * State tag for a writer lock held by this shared lock instance.
     */
    readonly type: (typeof SHARED_LOCK_WRITER_STATE)["WRITER_ACQUIRED"];
    /**
     * Time left before the writer lock expires. `null` when the lock is unexpirable.
     */
    readonly remainingTime: TimeSpan | null;
};

/**
 * Union of every state that can describe a writer lock.
 */
export type ISharedLockWriterState =
    | ISharedLockWriterUnavailableState
    | ISharedLockWriterAcquiredState;

/**
 * State returned when this shared lock instance does not hold a reader slot and the reader limit is not reached.
 */
export type ISharedLockReaderUnacquiredState = {
    /**
     * State tag for a reader semaphore where this instance holds no slot.
     */
    readonly type: (typeof SHARED_LOCK_READER_STATE)["READER_UNACQUIRED"];
    /**
     * Maximum number of reader slots allowed by the semaphore.
     */
    readonly limit: number;
    /**
     * Number of reader slots that are still free.
     */
    readonly freeSlotsCount: number;
    /**
     * Number of reader slots currently acquired by all instances.
     */
    readonly acquiredSlotsCount: number;
    /**
     * The `id` values of the shared lock instances that hold a reader slot.
     */
    readonly acquiredSlots: Array<string>;
};

/**
 * State returned when this shared lock instance holds a reader slot and the reader limit is not reached.
 */
export type ISharedLockReaderAcquiredState = {
    /**
     * State tag for a reader semaphore where this instance holds a slot.
     */
    readonly type: (typeof SHARED_LOCK_READER_STATE)["READER_ACQUIRED"];
    /**
     * Maximum number of reader slots allowed by the semaphore.
     */
    readonly limit: number;
    /**
     * Time left before this instance's reader slot expires. `null` when the slot is unexpirable.
     */
    readonly remainingTime: TimeSpan | null;
    /**
     * Number of reader slots that are still free.
     */
    readonly freeSlotsCount: number;
    /**
     * Number of reader slots currently acquired by all instances.
     */
    readonly acquiredSlotsCount: number;
    /**
     * The `id` values of the shared lock instances that hold a reader slot.
     */
    readonly acquiredSlots: Array<string>;
};

/**
 * State returned when every reader slot is acquired. This state is returned even when this shared lock instance holds a slot.
 */
export type ISharedLockReaderLimitReachedState = {
    /**
     * State tag for a reader semaphore that reached its limit.
     */
    readonly type: (typeof SHARED_LOCK_READER_STATE)["READER_LIMIT_REACHED"];
    /**
     * Maximum number of reader slots allowed by the semaphore.
     */
    readonly limit: number;
    /**
     * The `id` values of the shared lock instances that hold a reader slot.
     */
    readonly acquiredSlots: Array<string>;
};

/**
 * Union of every state that can describe a reader semaphore.
 */
export type ISharedLockReaderState =
    | ISharedLockReaderUnacquiredState
    | ISharedLockReaderAcquiredState
    | ISharedLockReaderLimitReachedState;

/**
 * Union of every state returned by the shared lock `getState` method.
 */
export type ISharedLockState =
    | ISharedLockExpiredState
    | ISharedLockWriterState
    | ISharedLockReaderState;
