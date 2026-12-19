/**
 * @module Cache
 */

import { KyselyCacheAdapter } from "@/cache/implementations/adapters/kysely-cache-adapter/kysely-cache-adapter.js";

import type { KyselyCacheAdapterSettings } from "@/cache/implementations/adapters/kysely-cache-adapter/kysely-cache-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link kyselyCacheProvider}.
 *
 * The `database` and `serde` settings are DI tokens resolved from the
 * container.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Implementations
 */
export type KyselyCacheProviderSettings<TType = unknown> = EnhancerSetting<
    KyselyCacheAdapter<TType>
> &
    ToTokenDeps<Pick<KyselyCacheAdapterSettings, "database" | "serde">> &
    Omit<KyselyCacheAdapterSettings, "database" | "serde">;

/**
 * The tokens exposed by {@link kyselyCacheProvider}.
 *
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Implementations
 */
export type KyselyCacheExports<TType = unknown> = {
    kyselyCache: KyselyCacheAdapter<TType>;
};

/**
 * Creates a provider factory that registers a {@link KyselyCacheAdapter}.
 *
 * The cache table and expiration index are created after the container is
 * initialized.
 *
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyCache` token.
 *
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Implementations
 */
export function kyselyCacheProvider<TType = unknown>(
    settings: KyselyCacheProviderSettings<TType>,
): ProviderFactory<KyselyCacheExports<TType>> {
    const { database, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyCache: container.registerFactory({
                label: KyselyCacheAdapter.name,
                enhance,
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
