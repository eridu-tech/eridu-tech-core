/**
 * @module Cache
 */

import { MemoryCacheAdapter } from "@/cache/implementations/adapters/memory-cache-adapter/memory-cache-adapter.js";

import type { MemoryCacheEntryData } from "@/cache/implementations/adapters/memory-cache-adapter/memory-cache-adapter.js";
import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link memoryCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * @group Implementations
 */
export type MemoryCacheProviderSettings<TType = unknown> = {
    /**
     * The map used to store cache entries.
     */
    map?: Map<string, MemoryCacheEntryData<TType>>;
};

/**
 * The tokens exposed by {@link memoryCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * @group Implementations
 */
export type MemoryCacheExports<TType = unknown> = {
    memoryCache: MemoryCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link MemoryCacheAdapter}.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryCache` token.
 *
 * @group Implementations
 */
export function memoryCacheProvider<TType = unknown>(
    settings: MemoryCacheProviderSettings<TType> = {},
): ProviderFactory<MemoryCacheExports<TType>> {
    return (container) => {
        return {
            memoryCache: container.registerValue({
                label: MemoryCacheAdapter.name,
                value: new MemoryCacheAdapter<TType>(settings.map),
                onBeforeDeInit: async (cache) => {
                    await cache.deInit();
                },
            }),
        };
    };
}
