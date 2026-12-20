/**
 * @module SharedLock
 */

import {
    FailedAcquireWriterLockError,
    FailedRefreshReaderSemaphoreError,
    FailedRefreshWriterLockError,
    FailedReleaseReaderSemaphoreError,
    FailedReleaseWriterLockError,
    LimitReachedReaderSemaphoreError,
    SHARED_LOCK_STATE,
} from "@/shared-lock/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    OnStreamLifeCycle,
    OPTION,
    optionNone,
    optionSome,
    resolveLazyable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    ISharedLock,
    ISharedLockAdapter,
    ISharedLockAdapterState,
    ISharedLockExpiredState,
    ISharedLockState,
} from "@/shared-lock/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    AsyncLazy,
    InternalSerdeIdentifiable,
    Option,
} from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type ISerializedSharedLock = {
    version: "1";
    key: string;
    lockId: string;
    limit: number;
    ttlInMs: number | null;
};

/**
 * @internal
 */
export type SharedLockSettings = {
    key: string;
    serializationId?: string;
    adapter: ISharedLockAdapter;
    limit: number;
    lockId: string;
    ttl: TimeSpan | null;
    defaultRefreshTime: TimeSpan;
};

/**
 * @internal
 */
export const SHARED_LOCK_CLASS_TAG = Symbol("Class:SharedLock");

/**
 * @internal
 */
export class SharedLock implements ISharedLock, InternalSerdeIdentifiable {
    /**
     * @internal
     */
    static internalSerialize(
        deserializedValue: ISharedLock,
    ): ISerializedSharedLock {
        return {
            version: "1",
            key: deserializedValue.key,
            limit: deserializedValue.limit,
            lockId: deserializedValue.id,
            ttlInMs: deserializedValue.ttl?.toMilliseconds() ?? null,
        };
    }

    readonly #adapter: ISharedLockAdapter;
    readonly #internalKey: string;
    readonly #lockId: string;
    #internalTtl: TimeSpan | null;
    readonly #defaultRefreshTime: TimeSpan;
    readonly #serializationId: string;
    readonly #internalLimit: number;

    constructor(settings: SharedLockSettings) {
        const {
            adapter,
            lockId,
            ttl,
            serializationId,
            defaultRefreshTime,
            limit,
            key,
        } = settings;

        this.#internalKey = key;
        this.#internalLimit = limit;
        this.#serializationId = serializationId ?? "";
        this.#adapter = adapter;
        this.#lockId = lockId;
        this.#internalTtl = ttl;
        this.#defaultRefreshTime = defaultRefreshTime;
    }

    /**
     * @internal
     */
    internalClassTag(): symbol {
        return SHARED_LOCK_CLASS_TAG;
    }

    /**
     * @internal
     */
    internalSerializationId(): string {
        return this.#serializationId;
    }

    async runReaderOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        await this.acquireReaderOrFail();
        try {
            return await resolveLazyable(asyncInvocable);
        } finally {
            await this.releaseReader();
        }
    }

    runReaderStream<TValue>(
        stream: AsyncIterable<TValue>,
    ): ReadableStream<TValue> {
        return ReadableStream.from(
            new OnStreamLifeCycle({
                stream,
                onBeforeStart: async () => {
                    await this.acquireReaderOrFail();
                },
                onEnd: async () => {
                    await this.releaseReader();
                },
            }),
        );
    }

    async acquireReader(): Promise<boolean> {
        return await this.#adapter.acquireReader({
            key: this.#internalKey,
            lockId: this.#lockId,
            limit: this.#internalLimit,
            ttl: this.#internalTtl?.toEndDate() ?? null,
        });
    }

    async acquireReaderOrFail(): Promise<void> {
        const hasAcquired = await this.acquireReader();
        if (!hasAcquired) {
            throw LimitReachedReaderSemaphoreError.create(this.#internalKey);
        }
    }

    async releaseReader(): Promise<boolean> {
        return await this.#adapter.releaseReader(
            this.#internalKey,
            this.#lockId,
        );
    }

    async releaseReaderOrFail(): Promise<void> {
        const hasReleased = await this.releaseReader();
        if (!hasReleased) {
            throw FailedReleaseReaderSemaphoreError.create(
                this.#internalKey,
                this.#lockId,
            );
        }
    }

    async refreshReader(
        ttl: ITimeSpan = this.#defaultRefreshTime,
    ): Promise<boolean> {
        const hasRefreshed = await this.#adapter.refreshReader(
            this.#internalKey,
            this.#lockId,
            TimeSpan.fromTimeSpan(ttl).toEndDate(),
        );
        if (hasRefreshed) {
            this.#internalTtl = TimeSpan.fromTimeSpan(ttl);
        }
        return hasRefreshed;
    }

    async refreshReaderOrFail(ttl?: ITimeSpan): Promise<void> {
        const hasRefreshed = await this.refreshReader(ttl);
        if (!hasRefreshed) {
            throw FailedRefreshReaderSemaphoreError.create(
                this.#internalKey,
                this.#lockId,
            );
        }
    }

    async runWriterOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        await this.acquireWriterOrFail();
        try {
            return await resolveLazyable(asyncInvocable);
        } finally {
            await this.releaseWriter();
        }
    }

    runWriterStream<TValue>(
        stream: AsyncIterable<TValue>,
    ): ReadableStream<TValue> {
        return ReadableStream.from(
            new OnStreamLifeCycle({
                stream,
                onBeforeStart: async () => {
                    await this.acquireWriterOrFail();
                },
                onEnd: async () => {
                    await this.releaseWriter();
                },
            }),
        );
    }

    async acquireWriter(): Promise<boolean> {
        return await this.#adapter.acquireWriter(
            this.#internalKey,
            this.#lockId,
            this.#internalTtl?.toEndDate() ?? null,
        );
    }

    async acquireWriterOrFail(): Promise<void> {
        const hasAcquired = await this.acquireWriter();
        if (!hasAcquired) {
            throw FailedAcquireWriterLockError.create(this.#internalKey);
        }
    }

    async releaseWriter(): Promise<boolean> {
        return await this.#adapter.releaseWriter(
            this.#internalKey,
            this.#lockId,
        );
    }

    async releaseWriterOrFail(): Promise<void> {
        const hasRelased = await this.releaseWriter();
        if (!hasRelased) {
            throw FailedReleaseWriterLockError.create(
                this.#internalKey,
                this.#lockId,
            );
        }
    }

    async refreshWriter(
        ttl: ITimeSpan = this.#defaultRefreshTime,
    ): Promise<boolean> {
        const hasRefreshed = await this.#adapter.refreshWriter(
            this.#internalKey,
            this.#lockId,
            TimeSpan.fromTimeSpan(ttl).toEndDate(),
        );
        if (hasRefreshed) {
            this.#internalTtl = TimeSpan.fromTimeSpan(ttl);
        }
        return hasRefreshed;
    }

    async refreshWriterOrFail(ttl?: ITimeSpan): Promise<void> {
        const hasRefreshed = await this.refreshWriter(ttl);
        if (!hasRefreshed) {
            throw FailedRefreshWriterLockError.create(
                this.#internalKey,
                this.#lockId,
            );
        }
    }

    get key(): string {
        return this.#internalKey;
    }

    get id(): string {
        return this.#lockId;
    }

    get ttl(): TimeSpan | null {
        return this.#internalTtl;
    }

    get limit(): number {
        return this.#internalLimit;
    }

    async forceRelease(): Promise<boolean> {
        return await this.#adapter.forceRelease(this.#internalKey);
    }

    #extractWriterState(
        state: ISharedLockAdapterState,
    ): Option<ISharedLockState> {
        if (state.writer && state.writer.owner === this.#lockId) {
            return optionSome({
                type: SHARED_LOCK_STATE.WRITER_ACQUIRED,
                remainingTime:
                    state.writer.expiration === null
                        ? null
                        : TimeSpan.fromDateRange({
                              start: new Date(),
                              end: state.writer.expiration,
                          }),
            });
        }

        if (state.writer && state.writer.owner !== this.#lockId) {
            return optionSome({
                type: SHARED_LOCK_STATE.WRITER_UNAVAILABLE,
                owner: state.writer.owner,
            });
        }

        return optionNone();
    }

    #extractReaderState(
        state: ISharedLockAdapterState,
    ): Option<ISharedLockState> {
        if (
            state.reader !== null &&
            state.reader.acquiredSlots.size >= state.reader.limit
        ) {
            return optionSome({
                type: SHARED_LOCK_STATE.READER_LIMIT_REACHED,
                limit: state.reader.limit,
                acquiredSlots: [...state.reader.acquiredSlots.keys()],
            });
        }

        const slotExpiration = state.reader?.acquiredSlots.get(this.#lockId);
        if (state.reader !== null && slotExpiration === undefined) {
            return optionSome({
                type: SHARED_LOCK_STATE.READER_UNACQUIRED,
                limit: state.reader.limit,
                freeSlotsCount:
                    state.reader.limit - state.reader.acquiredSlots.size,
                acquiredSlotsCount: state.reader.acquiredSlots.size,
                acquiredSlots: [...state.reader.acquiredSlots.keys()],
            });
        }

        if (state.reader !== null && slotExpiration !== undefined) {
            return optionSome({
                type: SHARED_LOCK_STATE.READER_ACQUIRED,
                acquiredSlots: [...state.reader.acquiredSlots.keys()],
                acquiredSlotsCount: state.reader.acquiredSlots.size,
                freeSlotsCount:
                    state.reader.limit - state.reader.acquiredSlots.size,
                limit: state.reader.limit,
                remainingTime:
                    slotExpiration === null
                        ? null
                        : TimeSpan.fromDateRange({
                              start: new Date(),
                              end: slotExpiration,
                          }),
            });
        }

        return optionNone();
    }

    async getState(): Promise<ISharedLockState> {
        const state = await this.#adapter.getState(this.#internalKey);
        if (state === null) {
            return {
                type: SHARED_LOCK_STATE.EXPIRED,
            } satisfies ISharedLockExpiredState;
        }

        const writerState = this.#extractWriterState(state);
        if (writerState.type === OPTION.SOME) {
            return writerState.value;
        }

        const readerState = this.#extractReaderState(state);
        if (readerState.type === OPTION.SOME) {
            return readerState.value;
        }

        throw UnexpectedError.create(
            "Invalid ISharedLockAdapterState, expected either the reader field must be defined or the writer field must be defined, but not both.",
        );
    }
}
