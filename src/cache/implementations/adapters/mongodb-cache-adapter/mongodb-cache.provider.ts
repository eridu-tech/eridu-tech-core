/**
 * @module Cache
 */

import { MongodbCacheAdapter } from "@/cache/implementations/adapters/mongodb-cache-adapter/mongodb-cache-adapter.js";

import type { MongodbCacheAdapterSettings } from "@/cache/implementations/adapters/mongodb-cache-adapter/mongodb-cache-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbCacheProvider}.
 *
 * The `database` and `serde` settings are DI tokens resolved from the
 * container.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Implementations
 */
export type MongodbCacheProviderSettings<TType = unknown> = EnhancerSetting<
    MongodbCacheAdapter<TType>
> &
    ToTokenDeps<Pick<MongodbCacheAdapterSettings, "database" | "serde">> &
    Omit<MongodbCacheAdapterSettings, "database" | "serde">;

/**
 * The tokens exposed by {@link mongodbCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Implementations
 */
export type MongodbCacheExports<TType = unknown> = {
    mongodbCache: MongodbCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link MongodbCacheAdapter}.
 *
 * The adapter indexes are created after the container is initialized.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbCache` token.
 *
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Implementations
 */
export function mongodbCacheProvider<TType = unknown>(
    settings: MongodbCacheProviderSettings<TType>,
): ProviderFactory<MongodbCacheExports<TType>> {
    const { database, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbCache: container.registerFactory({
                label: MongodbCacheAdapter.name,
                enhance,
                deps: {
                    database,
                    serde,
                },
                factory: (deps) => {
                    return new MongodbCacheAdapter<TType>({
                        database: deps.database,
                        serde: deps.serde,
                        ...rest,
                    });
                },
                onAfterInit: async (cache) => {
                    await cache.init();
                },
            }),
        };
    };
}
