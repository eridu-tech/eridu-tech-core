import { KyselyOttAdapter } from "@/ott/impl/adapters/kysely-ott-adapter/kysely-ott.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselyOttAdapterSettings } from "@/ott/impl/adapters/kysely-ott-adapter/kysely-ott.adapter.js";

/**
 * Settings for {@link kyselyOttProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type KyselyOttProviderSettings = EnhancerSetting<KyselyOttAdapter> &
    ToTokenDeps<Pick<KyselyOttAdapterSettings, "database">> &
    Omit<KyselyOttAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselyOttProvider}.
 */
export type KyselyOttExports = {
    /**
     * The one-time password adapter instance registered by {@link kyselyOttProvider}.
     */
    kyselyOtt: KyselyOttAdapter;
};

/**
 * Creates a provider factory that registers a {@link KyselyOttAdapter}.
 *
 * The one-time password table is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyOtt` token.
 */
export function kyselyOttProvider(
    settings: KyselyOttProviderSettings,
): ProviderFactory<KyselyOttExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyOtt: container.registerFactory({
                label: KyselyOttAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyOttAdapter({
                        database: deps.database,
                        ...rest,
                    });
                },
                onAfterInit: async (adapter) => {
                    await adapter.init();
                },
            }),
        };
    };
}
