/**
 * @module SharedLock
 */

import type { ISharedLockState } from "@/shared-lock/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { TimeSpan } from "@/time-span/implementations/_module-exports.js";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { AsyncLazy, Invocable } from "@/utilities/_module-exports.js";

/**
 * Reader-side operations of a shared lock.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/contracts"`
 * @group Contracts
 */
export type IReaderSemaphore = {
    /**
     * The `runReaderOrFail` method wraps an {@link Invocable | `Invocable`} with the `acquireReaderOrFail` and `releaseReader` methods.
     * @throws {LimitReachedReaderSemaphoreError}
     * @throws {UnableToAcquireReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while acquiring a reader slot
     * @throws {UnableToReleaseReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while releasing the reader slot after the function completes
     */
    runReaderOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue>;

    /**
     * The `runReaderStream` method wraps an async iterable with the `acquireReaderOrFail` and `releaseReader` methods.
     * The reader slot is acquired when iteration starts and released once iteration finishes, fails or is stopped early.
     *
     * @template TValue - The type of the values yielded by the stream
     * @param stream - The stream to consume while holding the reader slot
     * @returns A readable stream of `stream`'s values; the reader slot is released when the stream ends
     * @throws {LimitReachedReaderSemaphoreError} If all reader slots are already acquired
     * @throws {UnableToAcquireReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while acquiring a reader slot
     * @throws {UnableToReleaseReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while releasing the reader slot
     */
    runReaderStream<TValue>(
        stream: AsyncIterable<TValue>,
    ): ReadableStream<TValue>;

    /**
     * The `acquireReader` method acquires a reader slot only if the slot limit is not reached.
     *
     * @returns Returns true if the reader slot was acquired, otherwise false.
     * @throws {UnableToAcquireReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while acquiring a reader slot
     */
    acquireReader(): Promise<boolean>;

    /**
     * The `acquireReaderOrFail` method acquires a reader slot only if the slot limit is not reached.
     * Throws an error if the slot limit is reached.
     *
     * @throws {LimitReachedReaderSemaphoreError}
     * @throws {UnableToAcquireReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while acquiring a reader slot
     */
    acquireReaderOrFail(): Promise<void>;

    /**
     * The `releaseReader` method releases the current reader slot.
     *
     * @returns Returns true if the reader slot was released, false if no reader slot was held.
     * @throws {UnableToReleaseReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while releasing the reader slot
     */
    releaseReader(): Promise<boolean>;

    /**
     * The `releaseReaderOrFail` method releases the current slot.
     * Throws an error if the slot is not acquired.
     * @throws {FailedReleaseReaderSemaphoreError}
     * @throws {UnableToReleaseReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while releasing the reader slot
     */
    releaseReaderOrFail(): Promise<void>;

    /**
     * The `refreshReader` method updates the `ttl` of the slot when acquired.
     *
     * @returns Returns true if the slot is refreshed otherwise false is returned.
     * @throws {UnableToRefreshReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while refreshing the reader slot
     */
    refreshReader(ttl?: ITimeSpan): Promise<boolean>;

    /**
     * The `refreshReaderOrFail` method updates the `ttl` of the slot when acquired.
     * Throws an error if the slot is not acquired.
     * @throws {FailedRefreshReaderSemaphoreError}
     * @throws {UnableToRefreshReaderSemaphoreError} If the shared-lock adapter fails with an unexpected error while refreshing the reader slot
     */
    refreshReaderOrFail(ttl?: ITimeSpan): Promise<void>;
};

/**
 * Writer-side operations of a shared lock.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/contracts"`
 * @group Contracts
 */
export type IWriterLock = {
    /**
     * The `runWriterOrFail` method wraps an {@link Invocable | `Invocable`} with the `acquireWriterOrFail` and `releaseWriter` methods.
     * @throws {FailedAcquireWriterLockError}
     * @throws {UnableToAcquireWriterLockError} If the shared-lock adapter fails with an unexpected error while acquiring a writer lock
     * @throws {UnableToReleaseWriterLockError} If the shared-lock adapter fails with an unexpected error while releasing the writer lock after the function completes
     */
    runWriterOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue>;

    /**
     * The `runWriterStream` method wraps an async iterable with the `acquireWriterOrFail` and `releaseWriter` methods.
     * The writer lock is acquired when iteration starts and released once iteration finishes, fails or is stopped early.
     *
     * @template TValue - The type of the values yielded by the stream
     * @param stream - The stream to consume while holding the writer lock
     * @returns A readable stream of `stream`'s values; the writer lock is released when the stream ends
     * @throws {FailedAcquireWriterLockError} If the lock is already acquired by a different owner
     * @throws {UnableToAcquireWriterLockError} If the shared-lock adapter fails with an unexpected error while acquiring a writer lock
     * @throws {UnableToReleaseWriterLockError} If the shared-lock adapter fails with an unexpected error while releasing the writer lock
     */
    runWriterStream<TValue>(
        stream: AsyncIterable<TValue>,
    ): ReadableStream<TValue>;

    /**
     * The `acquireWriter` method acquires a lock only if the key is not already acquired by different owner.
     *
     * @returns Returns true if the lock is not already acquired otherwise false is returned.
     * @throws {UnableToAcquireWriterLockError} If the shared-lock adapter fails with an unexpected error while acquiring a writer lock
     */
    acquireWriter(): Promise<boolean>;

    /**
     * The `acquireWriterOrFail` method acquires a lock only if the key is not already acquired by different owner.
     * Throws an error if the lock is already acquired by different owner.
     *
     * @throws {FailedAcquireWriterLockError}
     * @throws {UnableToAcquireWriterLockError} If the shared-lock adapter fails with an unexpected error while acquiring a writer lock
     */
    acquireWriterOrFail(): Promise<void>;

    /**
     * The `releaseWriter` method releases a lock if owned by the same owner.
     *
     * @returns Returns true if the writer lock was released, false if it is not owned by this instance or does not exist.
     * @throws {UnableToReleaseWriterLockError} If the shared-lock adapter fails with an unexpected error while releasing the writer lock
     */
    releaseWriter(): Promise<boolean>;

    /**
     * The `releaseWriterOrFail` method releases a lock if owned by the same owner.
     * Throws an error if the lock is not owned by same owner.
     *
     * @throws {FailedReleaseWriterLockError}
     * @throws {UnableToReleaseWriterLockError} If the shared-lock adapter fails with an unexpected error while releasing the writer lock
     */
    releaseWriterOrFail(): Promise<void>;

    /**
     * The `refreshWriter` method updates the `ttl` of the lock if expireable and owned by the same owner.
     *
     * @returns Returns true if the lock is refreshed otherwise false is returned.
     * @throws {UnableToRefreshWriterLockError} If the shared-lock adapter fails with an unexpected error while refreshing the writer lock
     */
    refreshWriter(ttl?: ITimeSpan): Promise<boolean>;

    /**
     * The `refreshWriterOrFail` method updates the `ttl` of the lock if expireable and owned by the same owner.
     * Throws an error if the lock is not owned by same owner.
     * Throws an error if the key is unexpirable.
     *
     * @throws {FailedRefreshWriterLockError}
     * @throws {UnableToRefreshWriterLockError} If the shared-lock adapter fails with an unexpected error while refreshing the writer lock
     */
    refreshWriterOrFail(ttl?: ITimeSpan): Promise<void>;
};

/**
 * State and metadata methods for a shared lock instance.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/contracts"`
 * @group Contracts
 */
export type ISharedLockStateMethods = {
    /**
     * Returns the current state of the shared lock.
     *
     * @returns The current shared lock state.
     * @throws {UnableToGetStateSharedLockError} If the shared-lock adapter fails with an unexpected error while retrieving the shared lock state
     */
    getState(): Promise<ISharedLockState>;

    /**
     * The `key` of the `ISharedLock` instance.
     */
    readonly key: string;

    /**
     * The `id` of the `ISharedLock` instance.
     */
    readonly id: string;

    /**
     * The `ttl` of `ISharedLock` instance.
     */
    readonly ttl: TimeSpan | null;

    /**
     * Maximum number of active reader slots allowed for this shared lock.
     */
    readonly limit: number;
};

/**
 * Reader, writer and force-release operations of a shared lock.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/contracts"`
 * @group Contracts
 */
export type ISharedLockBase = IReaderSemaphore &
    IWriterLock & {
        /**
         * @throws {UnableToForceReleaseSharedLockError} If the shared-lock adapter fails with an unexpected error while force releasing the shared lock
         */
        forceRelease(): Promise<boolean>;
    };

/**
 * A complete shared lock combining its operations and state methods.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/contracts"`
 * @group Contracts
 */
export type ISharedLock = ISharedLockBase & ISharedLockStateMethods;
