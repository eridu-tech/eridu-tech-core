import { MongodbOttAdapter } from "@/ott/impl/adapters/mongodb-ott-adapter/mongodb-ott.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbOttAdapterSettings } from "@/ott/impl/adapters/mongodb-ott-adapter/mongodb-ott.adapter.js";

/**
 * Settings for {@link mongodbOttProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type MongodbOttProviderSettings = EnhancerSetting<MongodbOttAdapter> &
    ToTokenDeps<Pick<MongodbOttAdapterSettings, "database">> &
    Omit<MongodbOttAdapterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbOttProvider}.
 */
export type MongodbOttExports = {
    /**
     * The one-time password adapter instance registered by {@link mongodbOttProvider}.
     */
    mongodbOtt: MongodbOttAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbOttAdapter}.
 *
 * The adapter indexes are created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbOtt` token.
 */
export function mongodbOttProvider(
    settings: MongodbOttProviderSettings,
): ProviderFactory<MongodbOttExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbOtt: container.registerFactory({
                label: MongodbOttAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbOttAdapter({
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
