/* eslint-disable @typescript-eslint/unified-signatures */
/**
 * @module Cache
 */

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * A cache key that carries the type of the value stored under it.
 *
 * At runtime it is a plain string. The phantom `_type` property lets
 * TypeScript infer the cached value type from the key.
 *
 * @typeParam TType - The type of the value stored under the token.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type CacheToken<TType = unknown> = {
    /**
     * The cache key string.
     */
    readonly cacheKey: string;

    /**
     * Validates values stored under `cacheKey`.
     */
    readonly schema?: StandardSchemaV1<TType>;

    /**
     * Phantom type used only for inference; never set at runtime.
     */
    readonly _type?: TType;
};

/**
 * A cache key, given either as a plain string or as a {@link CacheToken}.
 *
 * @typeParam TType - The type of the value stored under the key.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type CacheTokenAware<TType = unknown> = string | CacheToken<TType>;

/**
 * Creates a typed cache key for values of type `TType`.
 *
 * @typeParam TType - The type of the value stored under the key.
 * @param key - The cache key string.
 * @returns The key as a {@link CacheTokenAware} for `TType`.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export function cacheToken<TType>(
    key: string,
    schema?: StandardSchemaV1<TType>,
): CacheToken<TType> {
    return {
        cacheKey: key,
        schema,
    };
}

/**
 * Read-only cache contract.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type IReadableCache<TShape = unknown> = {
    /**
     * Returns the value for `key`, or `null` when missing or expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    get<TType extends TShape>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null>;

    /**
     * Returns the value for `key`.
     *
     * @throws {KeyNotFoundCacheError} When the key is missing or expired.
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOrFail<TType extends TShape>(
        key: CacheTokenAware<TType>,
    ): Promise<TType>;

    /**
     * Returns the value for `key`, or `defaultValue` on a miss.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOr<TType extends TShape>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType>;

    /**
     * Returns `true` when `key` exists and has not expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    exists(key: CacheTokenAware): Promise<boolean>;

    /**
     * Returns `true` when `key` is missing or expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    missing(key: CacheTokenAware): Promise<boolean>;
};

/**
 * Settings for overriding how {@link IWritableCache.getOrPut} stores the entry
 * it writes.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type GetOrPutSettings = {
    /**
     * Time-to-live for the stored entry.
     * `null` means the entry never expires; when omitted the cache default is used.
     */
    ttl?: ITimeSpan | null;

    /**
     * Time-to-live for the lock that serializes concurrent `getOrPut` calls for
     * the same key. `null` means the lock never expires.
     *
     * Only used when a function is passed as `defaultValue`.
     */
    lockTtl?: ITimeSpan | null;
};

/**
 * Writable cache contract.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type IWritableCache<TSchema = unknown> = {
    /**
     * Stores `value` under `key`, replacing any existing entry.
     *
     * @param ttl - `null` means the entry never expires.
     *
     * @throws {UnableToPutCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    put<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void>;

    /**
     * Returns the value for `key`, or stores and returns `defaultValue` on a miss.
     *
     * Function defaults acquire a lock around the miss, so they can also throw
     * the lock errors below.
     *
     * @param settings - TTL and locking behavior for the write.
     *
     * @throws {UnableToGetCacheError} When the adapter fails to read.
     * @throws {UnableToPutCacheError} When the adapter fails to write.
     * @throws {ValidationError} When the schema rejects the value.
     * @throws {FailedAcquireLockError} When the lock is already held.
     * @throws {UnableToAcquireLockError} When the lock adapter fails to acquire.
     */
    getOrPut<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType>;

    /**
     * Removes `key` and returns its value, or `null` when missing.
     *
     * @throws {UnableToGetCacheError} When the adapter fails to read.
     * @throws {UnableToRemoveManyCacheError} When the adapter fails to remove.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getAndRemove<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null>;

    /**
     * Removes one or more keys. Missing keys are ignored.
     *
     * @throws {UnableToRemoveManyCacheError} When the adapter fails.
     */
    removeMany(keys: OneOrMore<CacheTokenAware<string>>): Promise<void>;

    /**
     * Removes every entry.
     *
     * @throws {UnableToRemoveByPrefixCacheError} When the adapter fails.
     */
    clear(): Promise<void>;
};

/**
 * Cache contract with both read and write access.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICacheBase<TSchema = unknown> = IReadableCache<TSchema> &
    IWritableCache<TSchema>;

/**
 * Full cache contract combining read/write access with schema validation.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICache<TShape = unknown> = IReadableCache<TShape> &
    IWritableCache<TShape>;
