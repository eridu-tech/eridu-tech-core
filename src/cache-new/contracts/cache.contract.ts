/**
 * @module Cache
 */

import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Read-only cache contract for retrieving entries independently of the
 * underlying storage backend.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type IReadableCache<TSchema = unknown> = {
    /**
     * Returns the cached value for `key`, or `null` when it is missing or expired.
     *
     * @param key - The cache key to look up.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while reading the entry.
     */
    get<TType extends TSchema>(key: string): Promise<TType | null>;

    /**
     * Returns the cached value for `key`.
     *
     * @param key - The cache key to look up.
     *
     * @throws {KeyNotFoundCacheError} If the key is missing or has expired.
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while reading the entry.
     */
    getOrFail<TType extends TSchema>(key: string): Promise<TType>;

    /**
     * Returns the cached value for `key`, or the result of `defaultValue` when it
     * is missing. The fallback is only evaluated on a miss.
     *
     * @param key - The cache key to look up.
     * @param defaultValue - Lazily produced fallback value.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while reading the entry.
     */
    getOr<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType>;

    /**
     * Returns `true` when `key` exists and has not expired.
     *
     * @param key - The cache key to check.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while checking the entry.
     */
    exists(key: string): Promise<boolean>;

    /**
     * Returns `true` when `key` is missing or has expired.
     *
     * @param key - The cache key to check.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while checking the entry.
     */
    missing(key: string): Promise<boolean>;
};

/**
 * Tuple returned by {@link IWritableCache.getOrPut}.
 *
 * `warm` is `true` when the value was already cached and `false` when this call
 * computed and stored it.
 *
 * @typeParam TType - The type of the cached value.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type GetOrPutResult<TType = unknown> = [value: TType, warm: boolean];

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
 * Writable cache contract for storing and removing entries independently of the
 * underlying storage backend.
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
     * @param key - The cache key to write.
     * @param value - The value to store.
     * @param ttl - Time-to-live for the entry; `null` means it never expires.
     *
     * @throws {UnableToPutCacheError} If the underlying cache adapter fails while writing the entry.
     */
    put<TType extends TSchema>(
        key: string,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void>;

    /**
     * Returns the cached value for `key`, or computes, stores and returns
     * `defaultValue` when it is missing.
     *
     * @param key - The cache key to look up.
     * @param defaultValue - Lazily produced value used and stored on a miss.
     * @param settings - TTL and locking behavior for the write.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while reading the entry.
     * @throws {UnableToPutCacheError} If the underlying cache adapter fails while writing the entry.
     */
    getOrPut<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<GetOrPutResult<TType>>;

    /**
     * Removes `key` and returns its value, or `null` when it was missing.
     *
     * @param key - The cache key to remove.
     *
     * @throws {UnableToGetCacheError} If the underlying cache adapter fails while reading the entry.
     * @throws {UnableToRemoveManyCacheError} If the underlying cache adapter fails while removing the entry.
     */
    getAndRemove<TType extends TSchema>(key: string): Promise<TType | null>;

    /**
     * Removes one or more keys. Missing keys are ignored.
     *
     * @param keys - A single key or an iterable of keys to remove.
     *
     * @throws {UnableToRemoveManyCacheError} If the underlying cache adapter fails while removing the entries.
     */
    removeMany(keys: OneOrMore<string>): Promise<void>;

    /**
     * Removes every entry in the cache.
     *
     * @throws {UnableToRemoveByPrefixCacheError} If the underlying cache adapter fails while removing the entries.
     */
    clear(): Promise<void>;
};

/**
 * Full cache contract combining read and write access.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICache<TSchema = unknown> = IReadableCache<TSchema> &
    IWritableCache<TSchema>;
