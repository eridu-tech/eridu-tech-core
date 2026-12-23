/**
 * @module Cache
 */

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { IAsyncDeinitizable, IAsyncPrunable } from "@/utilities/contracts/_module-exports.js";

/**
 * A cache entry stored in the memory adapter.
 *
 * @typeParam TValue - The type of the stored value.
 *
 * IMPORT_PATH: `"eridu-tech/cache/memory-cache-adapter"`
 * @group Adapters
 */
export type MemoryCacheEntryData<TValue = unknown> = {
    /**
     * The cached value.
     */
    value: TValue;

    /**
     * The expiration date, or `null` when the entry never expires.
     */
    expiration: Date | null;
};

/**
 * In-memory `ICacheAdapter` backed by a `Map`.
 *
 * Useful for tests and local workflows. `deInit()` clears all entries and
 * `removeAllExpired()` removes only expired entries.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/memory-cache-adapter"`
 * @group Adapters
 */
export class MemoryCacheAdapter<TType = unknown>
    implements ICacheAdapter<TType>, IAsyncDeinitizable, IAsyncPrunable
{
    readonly #map: Map<string, MemoryCacheEntryData<TType>>;

    /**
     * @param map - Optional `Map` used to store entries; defaults to a new
     * `Map`.
     */
    constructor(map = new Map<string, MemoryCacheEntryData<TType>>()) {
        this.#map = map;
    }

    #get(key: string): MemoryCacheEntryData<TType> | null {
        const cacheEntry = this.#map.get(key);
        if (cacheEntry === undefined) {
            return null;
        }
        if (cacheEntry.expiration === null) {
            return cacheEntry;
        }
        if (cacheEntry.expiration <= new Date()) {
            return null;
        }
        return cacheEntry;
    }

    /**
     * Removes all in-memory cache data.
     */
    deInit(): Promise<void> {
        this.#map.clear();
        return Promise.resolve();
    }

    /**
     * Removes all expired in-memory cache entries.
     */
    removeAllExpired(): Promise<void> {
        for (const key of this.#map.keys()) {
            if (this.#get(key) !== null) {
                continue;
            }

            this.#map.delete(key);
        }
        return Promise.resolve();
    }

    get(key: string): Promise<TType | null> {
        const cacheEntry = this.#get(key);
        if (cacheEntry === null) {
            return Promise.resolve(null);
        }
        return Promise.resolve(cacheEntry.value);
    }

    getOrPut(key: string, valueToAdd: TType, ttl: Date | null): Promise<TType> {
        const cacheEntry = this.#get(key);
        if (cacheEntry !== null) {
            return Promise.resolve(cacheEntry.value);
        }

        this.#map.set(key, {
            value: valueToAdd,
            expiration: ttl ?? null,
        });
        return Promise.resolve(valueToAdd);
    }

    getAndRemove(key: string): Promise<TType | null> {
        const cacheEntry = this.#get(key);
        this.#map.delete(key);
        if (cacheEntry === null) {
            return Promise.resolve(null);
        }
        return Promise.resolve(cacheEntry.value);
    }

    put(key: string, value: TType, ttl: Date | null): Promise<void> {
        this.#map.set(key, {
            value,
            expiration: ttl ?? null,
        });
        return Promise.resolve();
    }

    removeMany(keys: Array<string>): Promise<void> {
        for (const key of keys) {
            this.#map.delete(key);
        }
        return Promise.resolve();
    }

    removeByPrefix(prefix: string): Promise<void> {
        if (prefix === "") {
            this.#map.clear();
            return Promise.resolve();
        }
        for (const key of this.#map.keys()) {
            if (!key.startsWith(prefix)) {
                continue;
            }

            this.#map.delete(key);
        }
        return Promise.resolve();
    }
}
