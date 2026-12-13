/**
 * @module Cache
 */

/**
 * Low-level adapter contract for cache storage operations.
 *
 * Abstracts the underlying storage technology (Redis, database, memory, etc.)
 * behind a minimal key-value API that the higher-level cache contracts build on.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICacheAdapter<TType = unknown> = {
    /**
     * Returns the cached value for `key`, or `null` when it is missing or expired.
     *
     * @param key - The cache key to look up.
     */
    get(key: string): Promise<TType | null>;

    /**
     * Atomically returns the value for `key` and removes it.
     * Returns `null` when the entry is missing or expired.
     *
     * Optional; when omitted, `get` followed by `removeMany` is used.
     *
     * @param key - The cache key to take.
     */
    getAndRemove?(key: string): Promise<TType | null>;

    /**
     * Atomically returns the value for `key`, or stores and returns
     * `valueToAdd` when the entry is missing or expired.
     *
     * Optional; when omitted, `get` followed by `put` is used.
     *
     * @param key - The cache key to look up.
     * @param valueToAdd - The value to store on a miss.
     * @param ttl - Expiration date; `null` means it never expires.
     */
    getOrPut?(key: string, valueToAdd: TType, ttl: Date | null): Promise<TType>;

    /**
     * Stores `value` under `key` with the given expiration.
     *
     * @param key - The cache key to write.
     * @param value - The value to store.
     * @param ttl - Expiration date of the entry; `null` means it never expires.
     * @returns `true` when the entry was written.
     */
    put(key: string, value: TType, ttl: Date | null): Promise<void>;

    /**
     * Removes the given keys. Missing keys are ignored.
     *
     * @param keys - The cache keys to remove.
     * @returns `true` when at least one key was removed.
     */
    removeMany(keys: Array<string>): Promise<void>;

    /**
     * Removes every entry whose key starts with `prefix`.
     *
     * @param prefix - The key prefix to match.
     */
    removeByPrefix(prefix: string): Promise<void>;
};
