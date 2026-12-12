/**
 * @module Cache
 */

import type {
    ICacheAdapter,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ICache,
} from "@/cache-new/contracts/_module-exports.js";

/**
 * The `NoOpCacheAdapter` will do nothing and is used for easily mocking {@link ICache | `ICache`} for testing.
 *
 *
 * IMPORT_PATH: `"eridu-tech/cache/no-op-cache-adapter"`
 * @group Adapters
 */
export class NoOpCacheAdapter<TType = unknown> implements ICacheAdapter<TType> {
    get(_key: string): Promise<TType | null> {
        return Promise.resolve(null);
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
