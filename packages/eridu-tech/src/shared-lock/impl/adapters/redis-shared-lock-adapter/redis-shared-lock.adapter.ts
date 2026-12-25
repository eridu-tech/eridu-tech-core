import { removeRedisKeysByPrefix } from "@/redis-utilities/impl/core/_module.js";
import { sharedLockFactoryLua } from "@/shared-lock/impl/adapters/redis-shared-lock-adapter/lua/_module.js";
import {
    containsRedisClusterHashTag,
    UnexpectedError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    ISharedLockAdapter,
    ISharedLockAdapterState,
    SharedLockAcquireSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Redis, Result } from "ioredis";

/**
 * @internal
 */
type IRedisJsonWriterLockState = {
    owner: string;

    /**
     * As unix timestamp in milliseconds. Omitted when the writer lock never expires.
     */
    expiration?: number;
};

/**
 * @internal
 */
type IRedisJsonReaderSemaphore = {
    limit: number;

    /**
     * Slot id mapped to its expiration as unix timestamp in milliseconds.
     * `null` means the slot never expires.
     */
    acquiredSlots: Record<string, number | null>;
};

/**
 * @internal
 */
type IRedisJsonSharedLockState = {
    writer?: IRedisJsonWriterLockState;
    reader?: IRedisJsonReaderSemaphore;
};

declare module "ioredis" {
    /**
     * ioredis commands registered by {@link RedisSharedLockAdapter}.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Attempts to acquire the writer lock.
         * Fails when an active reader semaphore exists or another owner holds an unexpired writer lock.
         * Reacquiring by the same owner replaces the writer lock with the new expiration.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the acquirer and new owner
         * @param expiration As unix timestamp in milliseconds, or `null` for a lock that never expires
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the writer lock is acquired, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_acquire_writer(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            expiration: number | null,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Releases the writer lock when it is owned by `lockId` and no active reader semaphore exists.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the writer lock owner
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the writer lock is released, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_release_writer(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Extends the expiration of an active writer lock owned by `lockId`.
         * Fails when the writer lock is unexpirable or expired.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the writer lock owner
         * @param expiration As unix timestamp in milliseconds
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the writer lock is refreshed, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_refresh_writer(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            expiration: number,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Attempts to acquire a reader slot for `lockId`.
         * Fails when an active writer lock exists or the reader limit is reached.
         * When `lockId` already holds an active slot, it succeeds without changing that slot.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the acquirer and slot owner
         * @param limit Maximum number of concurrent reader slots
         * @param expiration As unix timestamp in milliseconds, or `null` for a slot that never expires
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the reader slot is acquired, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_acquire_reader(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            limit: number,
            expiration: number | null,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Releases the reader slot owned by `lockId`.
         * Fails when an active writer lock exists or the slot does not exist.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the reader slot owner
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the reader slot is released, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_release_reader(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Extends the expiration of an active reader slot owned by `lockId`.
         * Fails when the slot is missing, expired, or does not expire.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param lockId Unique ID of the reader slot owner
         * @param expiration As unix timestamp in milliseconds
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when the reader slot is refreshed, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_refresh_reader(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            lockId: string,
            expiration: number,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Removes the writer lock and reader semaphore for the given keys regardless of ownership.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param currentDate As unix timestamp in milliseconds
         * @returns `1` when an active shared lock existed, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_force_release(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Reads the current writer lock and reader semaphore state.
         * Expired entries are treated as missing.
         *
         * @param writerKey Key of the writer lock
         * @param readerKey Key of the reader semaphore
         * @param readerLimitKey Key of the reader semaphore limit
         * @param currentDate As unix timestamp in milliseconds
         * @returns {@link IRedisJsonSharedLockState | `IRedisJsonSharedLockState`} or `null` as json string.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_shared_lock_get_state(
            writerKey: string,
            readerKey: string,
            readerLimitKey: string,
            currentDate: number,
        ): Result<string, Context>;
    }
}

/**
 * Configuration for `RedisSharedLockAdapter`.
 * Requires a Redis client.
 */
export type RedisSharedLockAdapterSettings = {
    /**
     * The Redis client instance for shared lock state operations.
     * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
     */
    database: Redis | Cluster;

    /**
     * Wraps the key in a Redis hash tag, e.g. `lock` becomes `{lock}`, so keys
     * with the same name land in the same hash slot across clusters. Set it to
     * `false` to use the key as is, e.g. when it already contains a hash tag.
     *
     * @default true
     */
    useShardingKey?: boolean;
};

/**
 * To utilize the `RedisSharedLockAdapter`, you must install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package.
 *
 * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
 */
export class RedisSharedLockAdapter implements ISharedLockAdapter, IInitizable {
    readonly #database: Redis | Cluster;
    readonly #useShardingKey: boolean;

    constructor(settings: RedisSharedLockAdapterSettings) {
        const { database, useShardingKey = true } = settings;
        this.#database = database;
        this.#useShardingKey = useShardingKey;
    }

    #initAcquireWriterCommand(): void {
        if (typeof this.#database.eridu_shared_lock_acquire_writer === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_acquire_writer", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local expiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.acquireWriter(writerKey, readerKey, readerLimitKey, lockId, expiration)
            `,
        });
    }

    #initReleaseWriterCommand(): void {
        if (typeof this.#database.eridu_shared_lock_release_writer === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_release_writer", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local currentDate = tonumber(ARGV[2]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.releaseWriter(writerKey, readerKey, readerLimitKey, lockId)
            `,
        });
    }

    #initRefreshWriterCommand(): void {
        if (typeof this.#database.eridu_shared_lock_refresh_writer === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_refresh_writer", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local expiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.refreshWriter(writerKey, readerKey, readerLimitKey, lockId, expiration)
            `,
        });
    }

    #initAcquireReaderCommand(): void {
        if (typeof this.#database.eridu_shared_lock_acquire_reader === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_acquire_reader", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local limit = tonumber(ARGV[2]);
                local expiration = tonumber(ARGV[3]);
                local currentDate = tonumber(ARGV[4]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.acquireReader(writerKey, readerKey, readerLimitKey, lockId, limit, expiration)
            `,
        });
    }

    #initReleaseReaderCommand(): void {
        if (typeof this.#database.eridu_shared_lock_release_reader === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_release_reader", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local currentDate = tonumber(ARGV[2]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.releaseReader(writerKey, readerKey, readerLimitKey, lockId)
            `,
        });
    }

    #initRefreshReaderCommand(): void {
        if (typeof this.#database.eridu_shared_lock_refresh_reader === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_refresh_reader", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local lockId = ARGV[1];
                local newExpiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.refreshReader(writerKey, readerKey, readerLimitKey, lockId, newExpiration)
            `,
        });
    }

    #initForceReleaseCommand(): void {
        if (typeof this.#database.eridu_shared_lock_force_release === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_force_release", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local currentDate = tonumber(ARGV[1]);

                local sharedLock = sharedLockFactory(currentDate)
                return sharedLock.forceRelease(writerKey, readerKey, readerLimitKey)
            `,
        });
    }

    #initGetStateCommand(): void {
        if (typeof this.#database.eridu_shared_lock_get_state === "function") {
            return;
        }

        this.#database.defineCommand("eridu_shared_lock_get_state", {
            numberOfKeys: 3,
            lua: `
                ${sharedLockFactoryLua}

                local writerKey = KEYS[1];
                local readerKey = KEYS[2];
                local readerLimitKey = KEYS[3];
                local currentDate = tonumber(ARGV[1]);

                local sharedLock = sharedLockFactory(currentDate)
                local state = sharedLock.getState(writerKey, readerKey, readerLimitKey)
                return cjson.encode(state)
            `,
        });
    }

    init(): void {
        this.#initAcquireWriterCommand();
        this.#initReleaseWriterCommand();
        this.#initRefreshWriterCommand();
        this.#initAcquireReaderCommand();
        this.#initReleaseReaderCommand();
        this.#initRefreshReaderCommand();
        this.#initForceReleaseCommand();
        this.#initGetStateCommand();
    }

    #shardingKey(key: string): string {
        if (this.#useShardingKey && !containsRedisClusterHashTag(key)) {
            return `{${key}}`;
        }
        return key;
    }

    #toRedisKeys(key: string): {
        writerKey: string;
        readerKey: string;
        readerLimitKey: string;
    } {
        const hashTag = this.#shardingKey(key);
        return {
            writerKey: `${hashTag}__writer`,
            readerKey: `${hashTag}__reader`,
            readerLimitKey: `${hashTag}__reader__limit`,
        };
    }

    async acquireWriter(key: string, lockId: string, ttl: Date | null): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_acquire_writer(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            ttl?.getTime() ?? null,
            Date.now(),
        );
        return result === 1;
    }

    async releaseWriter(key: string, lockId: string): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_release_writer(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            Date.now(),
        );
        return result === 1;
    }

    async refreshWriter(key: string, lockId: string, ttl: Date): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_refresh_writer(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            ttl.getTime(),
            Date.now(),
        );
        return result === 1;
    }

    async acquireReader(settings: SharedLockAcquireSettings): Promise<boolean> {
        const { key, lockId, limit, ttl } = settings;
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_acquire_reader(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            limit,
            ttl?.getTime() ?? null,
            Date.now(),
        );
        return result === 1;
    }

    async releaseReader(key: string, lockId: string): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_release_reader(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            Date.now(),
        );
        return result === 1;
    }

    async refreshReader(key: string, lockId: string, ttl: Date): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_refresh_reader(
            writerKey,
            readerKey,
            readerLimitKey,
            lockId,
            ttl.getTime(),
            Date.now(),
        );
        return result === 1;
    }

    async forceRelease(key: string): Promise<boolean> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_shared_lock_force_release(
            writerKey,
            readerKey,
            readerLimitKey,
            Date.now(),
        );
        return result === 1;
    }

    async getState(key: string): Promise<ISharedLockAdapterState | null> {
        const { writerKey, readerKey, readerLimitKey } = this.#toRedisKeys(key);
        const json = JSON.parse(
            await this.#database.eridu_shared_lock_get_state(
                writerKey,
                readerKey,
                readerLimitKey,
                Date.now(),
            ),
        ) as IRedisJsonSharedLockState | null;
        if (json === null) {
            return null;
        }

        if (json.reader === undefined && json.writer !== undefined) {
            return {
                reader: null,
                writer: {
                    owner: json.writer.owner,
                    expiration:
                        json.writer.expiration === undefined
                            ? null
                            : new Date(json.writer.expiration),
                },
            };
        }

        if (json.writer === undefined && json.reader !== undefined) {
            return {
                writer: null,
                reader: {
                    limit: json.reader.limit,
                    acquiredSlots: new Map(
                        Object.entries(json.reader.acquiredSlots).map(([key_, expiration]) => {
                            if (expiration === null) {
                                return [key_, null] as const;
                            }
                            return [key_, new Date(expiration)];
                        }),
                    ),
                },
            };
        }

        throw UnexpectedError.create(
            "Invalid ISharedLockAdapterState, expected either the reader field must be defined or the writer field must be defined, but not both.",
        );
    }

    async removeByPrefix(prefix: string): Promise<void> {
        await removeRedisKeysByPrefix(this.#database, prefix, this.#useShardingKey);
    }
}
