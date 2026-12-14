/**
 * @module Cache
 */

import { RedisCacheAdapter } from "@/cache/implementations/adapters/redis-cache-adapter/redis-cache-adapter.js";

import type { RedisCacheAdapterSettings } from "@/cache/implementations/adapters/redis-cache-adapter/redis-cache-adapter.js";
import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link redisCacheProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type RedisCacheProviderSettings = WithTokenDeps<
    RedisCacheAdapterSettings,
    "database" | "serde"
>;

/**
 * The tokens exposed by {@link redisCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * @group Implementations
 */
export type RedisCacheExports<TType = unknown> = {
    redisCache: RedisCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link RedisCacheAdapter}.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisCache` token.
 *
 * @group Implementations
 */
export function redisCacheProvider<TType = unknown>(
    settings: RedisCacheProviderSettings,
): ProviderFactory<RedisCacheExports<TType>> {
    const { database, serde, ...rest } = settings;
    return (container) => {
        return {
            redisCache: container.registerFactory({
                label: RedisCacheAdapter.name,
                deps: {
                    database,
                    serde,
                },
                factory: (deps) => {
                    return new RedisCacheAdapter<TType>({
                        database: deps.database,
                        serde: deps.serde,
                        ...rest,
                    });
                },
                onAfterInit: (cache) => {
                    cache.init();
                },
            }),
        };
    };
}
