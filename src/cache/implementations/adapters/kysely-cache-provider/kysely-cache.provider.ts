/**
 * @module Cache
 */

import { KyselyCacheAdapter } from "@/cache/implementations/adapters/kysely-cache-adapter/kysely-cache-adapter.js";

import type { KyselyCacheAdapterSettings } from "@/cache/implementations/adapters/kysely-cache-adapter/kysely-cache-adapter.js";
import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link kyselyCacheProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type KyselyCacheProviderSettings = WithTokenDeps<
    KyselyCacheAdapterSettings,
    "database" | "serde"
>;

/**
 * The tokens exposed by {@link kyselyCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * @group Implementations
 */
export type KyselyCacheExports<TType = unknown> = {
    kyselyCache: KyselyCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link KyselyCacheAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyCache` token.
 *
 * @group Implementations
 */
export function kyselyCacheProvider<TType = unknown>(
    settings: KyselyCacheProviderSettings,
): ProviderFactory<KyselyCacheExports<TType>> {
    const { database, serde, ...rest } = settings;
    return (container) => {
        return {
            kyselyCache: container.registerFactory({
                label: KyselyCacheAdapter.name,
                deps: {
                    database,
                    serde,
                },
                factory: (deps) => {
                    return new KyselyCacheAdapter<TType>({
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
