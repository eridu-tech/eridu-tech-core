import { cacheFactoryLua } from "@/cache/impl/adapters/redis-cache-adapter/lua/_module.js";
import { removeRedisKeysByPrefix } from "@/redis-utilities/impl/core/_module.js";
import { containsRedisClusterHashTag } from "@/utilities/impl/core/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Redis, Result } from "ioredis";

declare module "ioredis" {
    /**
     * Cache commands added to the `ioredis` `RedisCommander` interface by
     * {@link RedisCacheAdapter} during initialization.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Reads a serialized cache entry without removing it.
         *
         * @param key - The cache key.
         * @param currentDate - The current time as a Unix timestamp in milliseconds.
         * @returns The serialized cache value or `null` when the entry is missing or expired.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get(key: string, currentDate: number): Result<string | null, Context>;

        /**
         * Reads a serialized cache entry and removes it in the same atomic Redis call.
         *
         * @param key - The cache key.
         * @param currentDate - The current time as a Unix timestamp in milliseconds.
         * @returns The serialized cache value or `null` when the entry is missing or expired.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get_and_remove(
            key: string,
            currentDate: number,
        ): Result<string | null, Context>;

        /**
         * Returns the existing serialized cache entry or stores the provided value when the entry is missing or expired.
         *
         * @param key - The cache key.
         * @param value - The serialized value to store on a miss.
         * @param expiration - Expiration time as a Unix timestamp in milliseconds, or `null` for a non-expiring entry.
         * @param currentDate - The current time as a Unix timestamp in milliseconds.
         * @returns The existing or newly stored serialized cache value.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get_or_add(
            key: string,
            value: string,
            expiration: number | null,
            currentDate: number,
        ): Result<string, Context>;

        /**
         * Stores a serialized cache entry and replaces any existing value and expiration.
         * An expiration that has already passed removes the entry instead of storing it.
         *
         * @param key - The cache key.
         * @param value - The serialized value to store.
         * @param expiration - Expiration time as a Unix timestamp in milliseconds, or `null` for a non-expiring entry.
         * @param currentDate - The current time as a Unix timestamp in milliseconds.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_put(
            key: string,
            value: string,
            expiration: number | null,
            currentDate: number,
        ): Result<1 | 0, Context>;
    }
}

/**
 * Configuration for `RedisCacheAdapter`.
 * Requires a Redis client and a serde for serializing cache values to strings.
 */
export type RedisCacheAdapterSettings = {
    /**
     * The Redis client instance for cache operations.
     */
    database: Redis | Cluster;

    /**
     * Serde instance for serializing and deserializing cache values to and from strings.
     */
    serde: ISerde<string>;

    /**
     * Wraps the key in a Redis hash tag, e.g. `user:1` becomes `{user:1}`, so
     * keys with the same name land in the same hash slot across clusters. Set it
     * to `false` to use the key as is, e.g. when it already contains a hash tag.
     *
     * @default true
     */
    useShardingKey?: boolean;
};

/**
 * Redis-backed cache adapter that uses Lua scripts for atomic operations.
 *
 * To use it, install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package
 * and supply an {@link ISerde | `ISerde`}, such as `SuperJsonSerdeAdapter`.
 * Call `init()` before using the adapter to define the Lua-backed commands on the
 * Redis client.
 */
export class RedisCacheAdapter<TType = unknown> implements ICacheAdapter<TType>, IInitizable {
    readonly #serde: ISerde<string>;
    readonly #database: Redis | Cluster;
    readonly #useShardingKey: boolean;

    constructor(settings: RedisCacheAdapterSettings) {
        const { database, serde, useShardingKey = true } = settings;
        this.#serde = serde;
        this.#database = database;
        this.#useShardingKey = useShardingKey;
    }

    #initGetCommand(): void {
        if (typeof this.#database.eridu_cache_get === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_get", {
            numberOfKeys: 1,
            lua: `
                ${cacheFactoryLua}

                local key = KEYS[1];
                local currentDate = tonumber(ARGV[1]);

                local cache = cacheFactory(currentDate)
                return cache.get(key)
            `,
        });
    }

    #initGetAndRemoveCommand(): void {
        if (typeof this.#database.eridu_cache_get_and_remove === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_get_and_remove", {
            numberOfKeys: 1,
            lua: `
                ${cacheFactoryLua}

                local key = KEYS[1];
                local currentDate = tonumber(ARGV[1]);

                local cache = cacheFactory(currentDate)
                return cache.getAndRemove(key)
            `,
        });
    }

    #initGetOrAddCommand(): void {
        if (typeof this.#database.eridu_cache_get_or_add === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_get_or_add", {
            numberOfKeys: 1,
            lua: `
                ${cacheFactoryLua}

                local key = KEYS[1];
                local value = ARGV[1];
                local expiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local cache = cacheFactory(currentDate)
                return cache.getOrPut(key, value, expiration)
            `,
        });
    }

    #initPutCommand(): void {
        if (typeof this.#database.eridu_cache_put === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_put", {
            numberOfKeys: 1,
            lua: `
                ${cacheFactoryLua}

                local key = KEYS[1];
                local value = ARGV[1];
                local expiration = tonumber(ARGV[2]);
                local currentDate = tonumber(ARGV[3]);

                local cache = cacheFactory(currentDate)
                cache.put(key, value, expiration)
            `,
        });
    }

    /**
     * Defines the Lua-backed cache commands on the Redis client.
     */
    init(): void {
        this.#initGetCommand();
        this.#initGetAndRemoveCommand();
        this.#initGetOrAddCommand();
        this.#initPutCommand();
    }

    #shardingKey(key: string): string {
        if (this.#useShardingKey && !containsRedisClusterHashTag(key)) {
            return `{${key}}`;
        }
        return key;
    }

    async get(key: string): Promise<TType | null> {
        const value = await this.#database.eridu_cache_get(this.#shardingKey(key), Date.now());
        if (value === null) {
            return null;
        }
        return this.#serde.deserialize(value);
    }

    async getAndRemove(key: string): Promise<TType | null> {
        const value = await this.#database.eridu_cache_get_and_remove(
            this.#shardingKey(key),
            Date.now(),
        );
        if (value === null) {
            return null;
        }
        return this.#serde.deserialize(value);
    }

    async getOrPut(key: string, valueToAdd: TType, ttl: Date | null): Promise<TType> {
        const value = await this.#database.eridu_cache_get_or_add(
            this.#shardingKey(key),
            this.#serde.serialize(valueToAdd),
            ttl?.getTime() ?? null,
            Date.now(),
        );
        return this.#serde.deserialize(value);
    }

    async put(key: string, value: TType, ttl: Date | null): Promise<void> {
        await this.#database.eridu_cache_put(
            this.#shardingKey(key),
            this.#serde.serialize(value),
            ttl?.getTime() ?? null,
            Date.now(),
        );
    }

    async removeMany(keys: Array<string>): Promise<void> {
        if (keys.length === 0) {
            return;
        }
        await this.#database.del(...keys.map((key) => this.#shardingKey(key)));
    }

    async removeByPrefix(prefix: string): Promise<void> {
        await removeRedisKeysByPrefix(this.#database, prefix, this.#useShardingKey);
    }
}
