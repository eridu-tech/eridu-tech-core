/**
 * @module Cache
 */

import type {
    ICacheAdapter,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ICache,
} from "@/cache/contracts/_module-exports.js";

/**
 * A no-op `ICacheAdapter` that stores nothing.
 *
 * Useful for tests and for disabling caching. Reads always miss and writes are
 * ignored.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/no-op-cache-adapter"`
 * @group Adapters
 */
export class NoOpCacheAdapter<TType = unknown> implements ICacheAdapter<TType> {
    get(_key: string): Promise<TType | null> {
        return Promise.resolve(null);
    }

    getAndRemove(_key: string): Promise<TType | null> {
        return Promise.resolve(null);
    }

    getOrPut(
        _key: string,
        valueToAdd: TType,
        _ttl: Date | null,
    ): Promise<TType> {
        return Promise.resolve(valueToAdd);
    }

    put(_key: string, _value: TType, _ttl: Date | null): Promise<void> {
        return Promise.resolve();
    }

    removeMany(_keys: Array<string>): Promise<void> {
        return Promise.resolve();
    }

    removeByPrefix(_prefix: string): Promise<void> {
        return Promise.resolve();
    }
}
