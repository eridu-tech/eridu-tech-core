import type { InferInstance } from "@/utilities/contracts/_module-exports.js";

/**
 * The error is thrown when trying to acquire a semaphore slot, but all slots are already taken.
 */
export class LimitReachedSemaphoreError extends Error {
    static create(key: string, cause?: unknown): LimitReachedSemaphoreError {
        return new LimitReachedSemaphoreError(key, `Key "${key}" has reached the limit`, cause);
    }

    /**
     * Note: Do not instantiate `LimitReachedSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = LimitReachedSemaphoreError.name;
    }
}

/**
 * The error is thrown when trying to refresh a semaphore slot that is already expired.
 */
export class FailedRefreshSemaphoreError extends Error {
    static create(key: string, slotId: string, cause?: unknown): FailedRefreshSemaphoreError {
        return new FailedRefreshSemaphoreError(
            key,
            slotId,
            `Failed to refresh slot "${slotId}" of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `FailedRefreshSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        readonly slotId: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = FailedRefreshSemaphoreError.name;
    }
}

/**
 * The error is thrown when trying to release a semaphore slot that is already expired.
 */
export class FailedReleaseSemaphoreError extends Error {
    static create(key: string, slotId: string, cause?: unknown): FailedReleaseSemaphoreError {
        return new FailedReleaseSemaphoreError(
            key,
            slotId,
            `Failed to release slot "${slotId}" of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `FailedReleaseSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        readonly slotId: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = FailedReleaseSemaphoreError.name;
    }
}

/**
 * The error is thrown when the underlying semaphore adapter fails with an unexpected error while acquiring a slot.
 * The original adapter error is preserved in the `cause` property.
 */
export class UnableToAcquireSemaphoreError extends Error {
    static create(key: string, cause?: unknown): UnableToAcquireSemaphoreError {
        return new UnableToAcquireSemaphoreError(
            key,
            `Unable to acquire slot of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToAcquireSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToAcquireSemaphoreError.name;
    }
}

/**
 * The error is thrown when the underlying semaphore adapter fails with an unexpected error while releasing a slot.
 * The original adapter error is preserved in the `cause` property.
 */
export class UnableToReleaseSemaphoreError extends Error {
    static create(key: string, slotId: string, cause?: unknown): UnableToReleaseSemaphoreError {
        return new UnableToReleaseSemaphoreError(
            key,
            slotId,
            `Unable to release slot "${slotId}" of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToReleaseSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        readonly slotId: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToReleaseSemaphoreError.name;
    }
}

/**
 * The error is thrown when the underlying semaphore adapter fails with an unexpected error while force releasing all slots.
 * The original adapter error is preserved in the `cause` property.
 */
export class UnableToForceReleaseAllSemaphoreError extends Error {
    static create(key: string, cause?: unknown): UnableToForceReleaseAllSemaphoreError {
        return new UnableToForceReleaseAllSemaphoreError(
            key,
            `Unable to force release all slots of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToForceReleaseAllSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToForceReleaseAllSemaphoreError.name;
    }
}

/**
 * The error is thrown when the underlying semaphore adapter fails with an unexpected error while refreshing a slot.
 * The original adapter error is preserved in the `cause` property.
 */
export class UnableToRefreshSemaphoreError extends Error {
    static create(key: string, slotId: string, cause?: unknown): UnableToRefreshSemaphoreError {
        return new UnableToRefreshSemaphoreError(
            key,
            slotId,
            `Unable to refresh slot "${slotId}" of key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToRefreshSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        readonly slotId: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToRefreshSemaphoreError.name;
    }
}

/**
 * The error is thrown when the underlying semaphore adapter fails with an unexpected error while retrieving the state of a semaphore.
 * The original adapter error is preserved in the `cause` property.
 */
export class UnableToGetStateSemaphoreError extends Error {
    static create(key: string, cause?: unknown): UnableToGetStateSemaphoreError {
        return new UnableToGetStateSemaphoreError(
            key,
            `Unable to get state of semaphore with key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToGetStateSemaphoreError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToGetStateSemaphoreError.name;
    }
}

/**
 *
 *
 */
export const UNABLE_SEMAPHORE_ERRORS = {
    UnableToAcquire: UnableToAcquireSemaphoreError,
    UnableToRelease: UnableToReleaseSemaphoreError,
    UnableToForceReleaseAll: UnableToForceReleaseAllSemaphoreError,
    UnableToRefresh: UnableToRefreshSemaphoreError,
    UnableToGetState: UnableToGetStateSemaphoreError,
} as const;

/**
 * Union of every semaphore error type caused by an unexpected adapter failure.
 * Covers each constructor listed in {@link UNABLE_SEMAPHORE_ERRORS}.
 */
export type AllUnableSemaphoreErrors = InferInstance<
    (typeof UNABLE_SEMAPHORE_ERRORS)[keyof typeof UNABLE_SEMAPHORE_ERRORS]
>;

/**
 *
 *
 */
export function isUnableToSemaphoreError(value: unknown): value is AllUnableSemaphoreErrors {
    for (const errorClass of Object.values(UNABLE_SEMAPHORE_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}

/**
 *
 *
 */
export const SEMAPHORE_ERRORS = {
    ReachedLimit: LimitReachedSemaphoreError,
    FailedRefresh: FailedRefreshSemaphoreError,
    FailedRelease: FailedReleaseSemaphoreError,
    ...UNABLE_SEMAPHORE_ERRORS,
} as const;

/**
 * Union of every semaphore error type.
 * Covers each constructor listed in {@link SEMAPHORE_ERRORS}.
 */
export type AllSemaphoreErrors = InferInstance<
    (typeof SEMAPHORE_ERRORS)[keyof typeof SEMAPHORE_ERRORS]
>;

/**
 *
 *
 */
export function isSemaphoreError(value: unknown): value is AllSemaphoreErrors {
    for (const errorClass of Object.values(SEMAPHORE_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
