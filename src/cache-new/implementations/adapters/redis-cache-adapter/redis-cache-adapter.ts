/**
 * @module Cache
 */

import { Cluster } from "ioredis";

import { cacheFactoryLua } from "@/cache-new/implementations/adapters/redis-cache-adapter/lua/_module.js";
import {
    UnexpectedError,
    containsRedisClusterHashTag,
} from "@/utilities/_module-exports.js";

import type { Redis, Result } from "ioredis";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/_module-exports.js";

declare module "ioredis" {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * @param key
         * @param currentDate As unix timestamp in miliseconds
         * @returns The serialized cache value or `null` when the entry is missing or expired.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get(
            key: string,
            currentDate: number,
        ): Result<string | null, Context>;

        /**
         * @param key
         * @param currentDate As unix timestamp in miliseconds
         * @returns The serialized cache value or `null` when the entry is missing or expired.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get_and_remove(
            key: string,
            currentDate: number,
        ): Result<string | null, Context>;

        /**
         * @param key
         * @param value
         * @param expiration As unix timestamp in miliseconds, or `null` for an unexpireable entry
         * @param currentDate As unix timestamp in miliseconds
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
         * @param key
         * @param value
         * @param expiration As unix timestamp in miliseconds, or `null` for an unexpireable entry
         * @param currentDate As unix timestamp in miliseconds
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
 * Requires a Redis client and a serde for serialising cache values to strings.
 *
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
 * @group Adapters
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
     * Wraps the key in a Redis hash tag, e.g. `lock` becomes `{lock}`, so keys
     * with the same name land in the same hash slot across clusters. Set it to
     * `false` to use the key as is, e.g. when it already contains a hash tag.
     *
     * @default true
     */
    useShardingKey?: boolean;
};

/**
 * To utilize the `RedisCacheAdapter`, you must install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package and supply a {@link ISerde | `ISerde`}, with adapter like {@link SuperJsonSerde | `SuperJsonSerde`}.
 *
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
 * @group Adapters
 */
export class RedisCacheAdapter<TType = unknown>
    implements ICacheAdapter<TType>, IInitizable
{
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
        const value = await this.#database.eridu_cache_get(
            this.#shardingKey(key),
            Date.now(),
        );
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

    async getOrPut(
        key: string,
        valueToAdd: TType,
        ttl: Date | null,
    ): Promise<TType> {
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

    /**
     * Escapes the characters that are special in a Redis glob pattern, plus the
     * escape character itself, so a prefix is matched literally.
     */
    static #escapeRedisChars(value: string): string {
        return value.replace(/[\\*?[\]]/g, (char) => `\\${char}`);
    }

    #databases(): Array<Redis> {
        if (this.#database instanceof Cluster) {
            return this.#database.nodes("all");
        }
        return [this.#database];
    }

    static async #removeByPrefix(
        database: Redis,
        prefix: string,
    ): Promise<void> {
        for await (const elements of database.scanStream({
            match: `${RedisCacheAdapter.#escapeRedisChars(prefix)}*`,
        })) {
            if (!Array.isArray(elements)) {
                throw UnexpectedError.create(
                    "Redis scan stream yielded a batch that is not an array",
                );
            }
            const strElements = elements.map((element) => {
                if (typeof element !== "string") {
                    throw UnexpectedError.create(
                        "Redis scan stream yielded a key that is not a string",
                    );
                }
                return element;
            });
            if (strElements.length === 0) {
                continue;
            }

            await database.del(strElements);
        }
    }

    async removeByPrefix(prefix: string): Promise<void> {
        for (const database of this.#databases()) {
            await RedisCacheAdapter.#removeByPrefix(database, prefix);
            // Sharded keys are stored with a leading hash tag, e.g. `{key}`.
            if (
                prefix !== "" &&
                this.#useShardingKey &&
                !containsRedisClusterHashTag(prefix)
            ) {
                await RedisCacheAdapter.#removeByPrefix(database, `{${prefix}`);
            }
        }
    }
}
