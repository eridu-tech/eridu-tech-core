import { removeRedisKeysByPrefix } from "@/redis-utilities/impl/core/_module.js";
import { semaphoreFactoryLua } from "@/semaphore/impl/adapters/redis-semaphore-adapter/lua/_module.js";
import { containsRedisClusterHashTag } from "@/utilities/impl/core/_module-exports.js";

import type {
    ISemaphoreAdapter,
    ISemaphoreAdapterState,
    SemaphoreAcquireSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Redis, Result } from "ioredis";

/**
 * @internal
 */
type IRedisJsonSemaphoreState = {
    limit: number;

    /**
     * Slot id mapped to its expiration as unix timestamp in milliseconds.
     * `null` means the slot never expires.
     */
    acquiredSlots: Record<string, number | null>;
};

declare module "ioredis" {
    /**
     * Redis commands registered by {@link RedisSemaphoreAdapter}.
     * Each command runs a Lua script that manages semaphore state.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Acquires a slot for the semaphore key while the slot limit is not reached.
         *
         * @param limitKey Key of the semaphore limit
         * @param expiration As unix timestamp in miliseconds, or `null` for an unexpireable slot
         * @param currentDate As unix timestamp in miliseconds
         * @returns `1` when the slot is acquired or already held, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_semaphore_acquire(
            key: string,
            limitKey: string,
            slotId: string,
            limit: number,
            expiration: number | null,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Releases a held slot from the semaphore key.
         *
         * @param limitKey Key of the semaphore limit
         * @param currentDate As unix timestamp in miliseconds
         * @returns `1` when the slot was released, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_semaphore_release(
            key: string,
            limitKey: string,
            slotId: string,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Removes every slot of the semaphore key regardless of ownership.
         *
         * @param limitKey Key of the semaphore limit
         * @param currentDate As unix timestamp in miliseconds
         * @returns `1` when the semaphore existed, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_semaphore_force_release_all(
            key: string,
            limitKey: string,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Updates the expiration of a held slot when the slot is expirable.
         *
         * @param limitKey Key of the semaphore limit
         * @param newExpiration As unix timestamp in miliseconds
         * @param currentDate As unix timestamp in miliseconds
         * @returns `1` when the slot was refreshed, otherwise `0`.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_semaphore_refresh(
            key: string,
            limitKey: string,
            slotId: string,
            newExpiration: number,
            currentDate: number,
        ): Result<1 | 0, Context>;

        /**
         * Returns the current state of the semaphore key as a json string.
         *
         * @param limitKey Key of the semaphore limit
         * @param currentDate As unix timestamp in miliseconds
         * @returns {@link IRedisJsonSemaphoreState | `IRedisJsonSemaphoreState`} or `null` as json string.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_semaphore_get_state(
            key: string,
            limitKey: string,
            currentDate: number,
        ): Result<string, Context>;
    }
}

// acquiredSlots: Map<string, Date | null>;

/**
 * Configuration for `RedisSemaphoreAdapter`.
 * Requires a Redis client.
 */
export type RedisSemaphoreAdapterSettings = {
    /**
     * The Redis client instance for semaphore state operations.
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
 * @internal
 */
type SemaphoreKeys = {
    slotKey: string;
    limitKey: string;
};

/**
 * To utilize the `RedisSemaphoreAdapter`, you must install the `"ioredis"` package.
 *
 * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
 */
export class RedisSemaphoreAdapter implements ISemaphoreAdapter, IInitizable {
    readonly #database: Redis | Cluster;
    readonly #useShardingKey: boolean;

    constructor(settings: RedisSemaphoreAdapterSettings) {
        const { database, useShardingKey = true } = settings;
        this.#database = database;
        this.#useShardingKey = useShardingKey;
    }

    #initAcquireCommand(): void {
        if (typeof this.#database.eridu_semaphore_acquire === "function") {
            return;
        }

        this.#database.defineCommand("eridu_semaphore_acquire", {
            numberOfKeys: 2,
            lua: `
                ${semaphoreFactoryLua}

                local key = KEYS[1];
                local limitKey = KEYS[2];
                local slotId = ARGV[1];
                local limit = tonumber(ARGV[2]);
                local expiration = tonumber(ARGV[3]);
                local currentDate = tonumber(ARGV[4]);

                local semaphore = semaphoreFactory(currentDate)
                return semaphore.acquire(key, limitKey, slotId, limit, expiration)
            `,
        });
    }

    #initReleaseCommand(): void {
        if (typeof this.#database.eridu_semaphore_release === "function") {
            return;
        }
        this.#database.defineCommand("eridu_semaphore_release", {
            numberOfKeys: 2,
            lua: `
                ${semaphoreFactoryLua}

                local key = KEYS[1];
                local limitKey = KEYS[2];
                local slotId = ARGV[1];
                local currentDate = tonumber(ARGV[2]);

                local semaphore = semaphoreFactory(currentDate)
                return semaphore.release(key, limitKey, slotId)
            `,
        });
    }

    #initForceReleaseAllCommand(): void {
        if (typeof this.#database.eridu_semaphore_force_release_all === "function") {
            return;
        }

        this.#database.defineCommand("eridu_semaphore_force_release_all", {
            numberOfKeys: 2,
            lua: `
                ${semaphoreFactoryLua}

                local key = KEYS[1];
                local limitKey = KEYS[2];
                local currentDate = tonumber(ARGV[1]);

                local semaphore = semaphoreFactory(currentDate)
                return semaphore.forceReleaseAll(key, limitKey)
            `,
        });
    }

    #initRefreshCommand(): void {
        if (typeof this.#database.eridu_semaphore_refresh === "function") {
            return;
        }

        this.#database.defineCommand("eridu_semaphore_refresh", {
            numberOfKeys: 2,
            lua: `
                ${semaphoreFactoryLua}

                local key = KEYS[1];
                local limitKey = KEYS[2];
                local slotId = ARGV[1];
                local newExpiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local semaphore = semaphoreFactory(currentDate)
                return semaphore.refresh(key, limitKey, slotId, newExpiration)
            `,
        });
    }

    #initGetStateCommand(): void {
        if (typeof this.#database.eridu_semaphore_get_state === "function") {
            return;
        }

        this.#database.defineCommand("eridu_semaphore_get_state", {
            numberOfKeys: 2,
            lua: `
                ${semaphoreFactoryLua}

                local key = KEYS[1];
                local limitKey = KEYS[2];
                local currentDate = tonumber(ARGV[1]);

                local semaphore = semaphoreFactory(currentDate)
                local state = semaphore.getState(key, limitKey)
                return cjson.encode(state)
            `,
        });
    }

    init(): void {
        this.#initAcquireCommand();
        this.#initReleaseCommand();
        this.#initForceReleaseAllCommand();
        this.#initRefreshCommand();
        this.#initGetStateCommand();
    }

    #shardingKey(key: string): string {
        if (this.#useShardingKey && !containsRedisClusterHashTag(key)) {
            return `{${key}}`;
        }
        return key;
    }

    #toRedisKeys(key: string): SemaphoreKeys {
        const slotKey = this.#shardingKey(key);
        return {
            slotKey,
            limitKey: `${slotKey}__limit`,
        };
    }

    async acquire(settings: SemaphoreAcquireSettings): Promise<boolean> {
        const { key, slotId, limit, ttl } = settings;
        const { slotKey, limitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_semaphore_acquire(
            slotKey,
            limitKey,
            slotId,
            limit,
            ttl?.getTime() ?? null,
            Date.now(),
        );
        return result === 1;
    }

    async release(key: string, slotId: string): Promise<boolean> {
        const { slotKey, limitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_semaphore_release(
            slotKey,
            limitKey,
            slotId,
            Date.now(),
        );
        return result === 1;
    }

    async forceReleaseAll(key: string): Promise<boolean> {
        const { slotKey, limitKey } = this.#toRedisKeys(key);
        const hasDeleted = await this.#database.eridu_semaphore_force_release_all(
            slotKey,
            limitKey,
            Date.now(),
        );
        return hasDeleted === 1;
    }

    async refresh(key: string, slotId: string, ttl: Date): Promise<boolean> {
        const { slotKey, limitKey } = this.#toRedisKeys(key);
        const result = await this.#database.eridu_semaphore_refresh(
            slotKey,
            limitKey,
            slotId,
            ttl.getTime(),
            Date.now(),
        );
        return result === 1;
    }

    async getState(key: string): Promise<ISemaphoreAdapterState | null> {
        const { slotKey, limitKey } = this.#toRedisKeys(key);
        const json = JSON.parse(
            await this.#database.eridu_semaphore_get_state(slotKey, limitKey, Date.now()),
        ) as IRedisJsonSemaphoreState | null;
        if (json === null) {
            return null;
        }
        return {
            limit: json.limit,
            acquiredSlots: new Map(
                Object.entries(json.acquiredSlots).map(([key_, expiration]) => {
                    if (expiration === null) {
                        return [key_, null] as const;
                    }
                    return [key_, new Date(expiration)];
                }),
            ),
        };
    }

    async removeByPrefix(prefix: string): Promise<void> {
        await removeRedisKeysByPrefix(this.#database, prefix, this.#useShardingKey);
    }
}
