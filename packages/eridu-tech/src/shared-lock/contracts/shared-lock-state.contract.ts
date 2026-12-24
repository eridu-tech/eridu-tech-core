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
 *
 *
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
 *
 *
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
 *
 *
 */
export type SharedLockState = (typeof SHARED_LOCK_STATE)[keyof typeof SHARED_LOCK_STATE];

/**
 *
 *
 */
export type ISharedLockExpiredState = {
    type: (typeof SHARED_LOCK_STATE)["EXPIRED"];
};

/**
 *
 *
 */
export type ISharedLockWriterUnavailableState = {
    type: (typeof SHARED_LOCK_WRITER_STATE)["WRITER_UNAVAILABLE"];

    owner: string;
};

/**
 *
 *
 */
export type ISharedLockWriterAcquiredState = {
    type: (typeof SHARED_LOCK_WRITER_STATE)["WRITER_ACQUIRED"];
    remainingTime: TimeSpan | null;
};

/**
 *
 *
 */
export type ISharedLockWriterState =
    | ISharedLockWriterUnavailableState
    | ISharedLockWriterAcquiredState;

/**
 *
 *
 */
export type ISharedLockReaderUnacquiredState = {
    type: (typeof SHARED_LOCK_READER_STATE)["READER_UNACQUIRED"];
    limit: number;
    freeSlotsCount: number;
    acquiredSlotsCount: number;
    acquiredSlots: Array<string>;
};

/**
 *
 *
 */
export type ISharedLockReaderAcquiredState = {
    type: (typeof SHARED_LOCK_READER_STATE)["READER_ACQUIRED"];
    limit: number;
    remainingTime: TimeSpan | null;
    freeSlotsCount: number;
    acquiredSlotsCount: number;
    acquiredSlots: Array<string>;
};

/**
 *
 *
 */
export type ISharedLockReaderLimitReachedState = {
    type: (typeof SHARED_LOCK_READER_STATE)["READER_LIMIT_REACHED"];
    limit: number;
    acquiredSlots: Array<string>;
};

/**
 *
 *
 */
export type ISharedLockReaderState =
    | ISharedLockReaderUnacquiredState
    | ISharedLockReaderAcquiredState
    | ISharedLockReaderLimitReachedState;

/**
 *
 *
 */
export type ISharedLockState =
    | ISharedLockExpiredState
    | ISharedLockWriterState
    | ISharedLockReaderState;
