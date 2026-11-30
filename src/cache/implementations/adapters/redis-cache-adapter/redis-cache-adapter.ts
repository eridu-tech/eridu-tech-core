/**
 * @module Cache
 */

import { ReplyError } from "ioredis";

import { RedisCacheAdapterSerde } from "@/cache/implementations/adapters/redis-cache-adapter/redis-cache-adapter-serde.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { Redis, Result } from "ioredis";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { InvocableFn, Promisable } from "@/utilities/_module-exports.js";

declare module "ioredis" {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_increment(
            key: string,
            number: string,
        ): Result<number, Context>;

        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_cache_get_or_add(
            key: string,
            value: string,
            ttlInMs: number,
        ): Result<string, Context>;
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
    database: Redis;
    /**
     * Serde instance for serializing and deserializing cache values to and from strings.
     */
    serde: ISerde<string>;
};

/**
 * To utilize the `RedisCacheAdapter`, you must install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package and supply a {@link ISerde | `ISerde`}, with adapter like {@link SuperJsonSerde | `SuperJsonSerde`}.
 *
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
 * @group Adapters
 */
export class RedisCacheAdapter<
    TType = unknown,
> implements ICacheAdapter<TType> {
    static #isRedisTypeError(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/explicit-module-boundary-types
        value: any,
    ): boolean {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return (
            value instanceof ReplyError &&
            // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
            value.message.includes("ERR value is not a valid float")
        );
    }

    /**
     * Escapes the characters that are special in a Redis glob pattern, plus the
     * escape character itself, so a prefix is matched literally.
     */
    static #escapeRedisChars(value: string): string {
        return value.replace(/[\\*?[\]]/g, (char) => `\\${char}`);
    }

    readonly #serde: ISerde<string>;
    readonly #database: Redis;

    constructor(settings: RedisCacheAdapterSettings) {
        const { database, serde } = settings;
        this.#database = database;
        this.#serde = new RedisCacheAdapterSerde(serde);
        this.#initIncrementCommand();
        this.#initGetOrAddCommand();
    }

    #initGetOrAddCommand(): void {
        if (typeof this.#database.eridu_cache_get_or_add === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_get_or_add", {
            numberOfKeys: 1,
            lua: `
                local key = KEYS[1]
                local newValue = ARGV[1]
                local ttl = tonumber(ARGV[2])
                local existing = redis.call("get", key)
                if existing then
                    return existing
                end
                if ttl == -1 then
                    redis.call("set", key, newValue)
                else
                    redis.call("set", key, newValue, "PXAT", ttl)
                end
                return newValue
                `,
        });
    }

    async getOrAdd(
        key: string,
        valueToAdd: InvocableFn<[], Promisable<TType>>,
        ttl: Date | null,
    ): Promise<TType> {
        const serializedValue = this.#serde.serialize(valueToAdd());
        const ttlInMs = ttl?.getTime() ?? -1;
        const result = await this.#database.eridu_cache_get_or_add(
            key,
            serializedValue,
            ttlInMs,
        );
        return this.#serde.deserialize(result);
    }

    #initIncrementCommand(): void {
        if (typeof this.#database.eridu_cache_increment === "function") {
            return;
        }

        this.#database.defineCommand("eridu_cache_increment", {
            numberOfKeys: 1,
            lua: `
                local hasKey = redis.call("exists", KEYS[1])
        
                if hasKey == 1 then
                    redis.call("incrbyfloat", KEYS[1], tonumber(ARGV[1]))
                end
                
                return hasKey
                `,
        });
    }

    async get(key: string): Promise<TType | null> {
        const value = await this.#database.get(key);
        if (value === null) {
            return null;
        }
        return this.#serde.deserialize(value);
    }

    async getAndRemove(key: string): Promise<TType | null> {
        const value = await this.#database.getdel(key);
        if (value === null) {
            return null;
        }
        return this.#serde.deserialize(value);
    }

    async add(key: string, value: TType, ttl: Date | null): Promise<boolean> {
        const serializedValue = this.#serde.serialize(value);
        if (ttl === null) {
            const result = await this.#database.set(key, serializedValue, "NX");
            return result === "OK";
        }
        const result = await this.#database.set(
            key,
            serializedValue,
            "PXAT",
            ttl.getTime(),
            "NX",
        );
        return result === "OK";
    }

    async put(key: string, value: TType, ttl: Date | null): Promise<boolean> {
        const serializedValue = this.#serde.serialize(value);
        if (ttl === null) {
            const result = await this.#database.set(
                key,
                serializedValue,
                "GET",
            );
            return result !== null;
        }
        const result = await this.#database.set(
            key,
            serializedValue,
            "PXAT",
            ttl.getTime(),
            "GET",
        );
        return result !== null;
    }

    async update(key: string, value: TType): Promise<boolean> {
        const result = await this.#database.set(
            key,
            this.#serde.serialize(value),
            "XX",
        );
        return result === "OK";
    }

    async increment(key: string, value: number): Promise<boolean> {
        try {
            const redisResult = await this.#database.eridu_cache_increment(
                key,
                this.#serde.serialize(value),
            );
            const keyExists = redisResult === 1;
            return keyExists;
        } catch (error: unknown) {
            if (!RedisCacheAdapter.#isRedisTypeError(error)) {
                throw error;
            }
            throw new TypeError(
                `Unable to increment or decrement none number type key "${key}"`,
            );
        }
    }

    async removeMany(keys: Array<string>): Promise<boolean> {
        const deleteResult = await this.#database.del(...keys);
        return deleteResult > 0;
    }

    async #removeAll(): Promise<void> {
        await this.#database.flushdb();
    }

    async removeByPrefix(prefix: string): Promise<void> {
        if (prefix === "") {
            await this.#removeAll();
            return;
        }
        for await (const elements of this.#database.scanStream({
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

            await this.#database.del(strElements);
        }
    }
}
