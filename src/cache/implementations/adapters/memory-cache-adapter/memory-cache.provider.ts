/**
 * @module Cache
 */

import { MemoryCacheAdapter } from "@/cache/implementations/adapters/memory-cache-adapter/memory-cache-adapter.js";

import type { MemoryCacheEntryData } from "@/cache/implementations/adapters/memory-cache-adapter/memory-cache-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link memoryCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/memory-cache-adapter"`
 * @group Implementations
 */
export type MemoryCacheProviderSettings<TType = unknown> = EnhancerSetting<
    MemoryCacheAdapter<TType>
> & {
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
 * IMPORT_PATH: `"eridu-tech/cache/memory-cache-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/cache/memory-cache-adapter"`
 * @group Implementations
 */
export function memoryCacheProvider<TType = unknown>(
    settings: MemoryCacheProviderSettings<TType> = {},
): ProviderFactory<MemoryCacheExports<TType>> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memoryCache: container.registerValue({
                label: MemoryCacheAdapter.name,
                enhance,
                value: new MemoryCacheAdapter<TType>(map),
                onBeforeDeInit: async (cache) => {
                    await cache.deInit();
                },
            }),
        };
    };
}
