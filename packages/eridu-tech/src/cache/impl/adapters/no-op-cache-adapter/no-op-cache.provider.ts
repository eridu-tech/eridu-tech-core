import { NoOpCacheAdapter } from "@/cache/impl/adapters/no-op-cache-adapter/no-op-cache.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 */
export type NoOpCacheExports<TType = unknown> = {
    /**
     * The cache adapter instance registered by {@link noOpCacheProvider}.
     */
    noOpCache: NoOpCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link NoOpCacheAdapter}.
 *
 * @typeParam TType - The type of the cached values.
 * @returns A provider factory exposing the `noOpCache` token.
 */
export function noOpCacheProvider<TType = unknown>(): ProviderFactory<NoOpCacheExports<TType>> {
    return (container) => {
        return {
            noOpCache: container.registerValue({
                label: NoOpCacheAdapter.name,
                value: new NoOpCacheAdapter<TType>(),
            }),
        };
    };
}
