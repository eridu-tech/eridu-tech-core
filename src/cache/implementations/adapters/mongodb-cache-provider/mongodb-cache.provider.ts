/**
 * @module Cache
 */

import { MongodbCacheAdapter } from "@/cache/implementations/adapters/mongodb-cache-adapter/mongodb-cache-adapter.js";

import type { MongodbCacheAdapterSettings } from "@/cache/implementations/adapters/mongodb-cache-adapter/mongodb-cache-adapter.js";
import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbCacheProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type MongodbCacheProviderSettings = WithTokenDeps<
    MongodbCacheAdapterSettings,
    "database" | "serde"
>;

/**
 * The tokens exposed by {@link mongodbCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * @group Implementations
 */
export type MongodbCacheExports<TType = unknown> = {
    mongodbCache: MongodbCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link MongodbCacheAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbCache` token.
 *
 * @group Implementations
 */
export function mongodbCacheProvider<TType = unknown>(
    settings: MongodbCacheProviderSettings,
): ProviderFactory<MongodbCacheExports<TType>> {
    const { database, serde, ...rest } = settings;
    return (container) => {
        return {
            mongodbCache: container.registerFactory({
                label: MongodbCacheAdapter.name,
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
