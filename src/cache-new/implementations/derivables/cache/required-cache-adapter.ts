/**
 * @module Cache
 */

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";

/**
 * Wraps an {@link ICacheAdapter | `ICacheAdapter`} and fills in the optional
 * `getAndRemove` and `getOrPut` methods with fallbacks, so callers always get a
 * complete adapter.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 * @internal
 */
export class RequiredCacheAdapter<TType> implements Required<
    ICacheAdapter<TType>
> {
    readonly #adapter: ICacheAdapter<TType>;

    constructor(adapter: ICacheAdapter<TType>) {
        this.#adapter = adapter;
    }

    get(key: string): Promise<TType | null> {
        return this.#adapter.get(key);
    }

    async getAndRemove(key: string): Promise<TType | null> {
        if (this.#adapter.getAndRemove !== undefined) {
            return this.#adapter.getAndRemove(key);
        }

        const value = await this.#adapter.get(key);
        if (value !== null) {
            await this.#adapter.removeMany([key]);
        }
        return value;
    }

    async getOrPut(
        key: string,
        valueToAdd: TType,
        ttl: Date | null,
    ): Promise<TType> {
        if (this.#adapter.getOrPut !== undefined) {
            return this.#adapter.getOrPut(key, valueToAdd, ttl);
        }

        const value = await this.#adapter.get(key);
        if (value === null) {
            await this.#adapter.put(key, valueToAdd, ttl);
            return valueToAdd;
        }
        return value;
    }

    put(key: string, value: TType, ttl: Date | null): Promise<void> {
        return this.#adapter.put(key, value, ttl);
    }

    removeMany(keys: Array<string>): Promise<void> {
        return this.#adapter.removeMany(keys);
    }

    removeByPrefix(prefix: string): Promise<void> {
        return this.#adapter.removeByPrefix(prefix);
    }
}
