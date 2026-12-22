/**
 * @module Cache
 */

import { RedisCacheAdapter } from "@/cache/implementations/adapters/redis-cache-adapter/redis-cache-adapter.js";

import type { RedisCacheAdapterSettings } from "@/cache/implementations/adapters/redis-cache-adapter/redis-cache-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link redisCacheProvider}.
 *
 * The `database` and `serde` settings are DI tokens resolved from the
 * container.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
 * @group Implementations
 */
export type RedisCacheProviderSettings<TType = unknown> = EnhancerSetting<
    RedisCacheAdapter<TType>
> &
    ToTokenDeps<Pick<RedisCacheAdapterSettings, "database" | "serde">> &
    Omit<RedisCacheAdapterSettings, "database" | "serde">;

/**
 * The tokens exposed by {@link redisCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/cache/redis-cache-adapter"`
 * @group Implementations
 */
export function redisCacheProvider<TType = unknown>(
    settings: RedisCacheProviderSettings<TType>,
): ProviderFactory<RedisCacheExports<TType>> {
    const { database, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisCache: container.registerFactory({
                label: RedisCacheAdapter.name,
                enhance,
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
