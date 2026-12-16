/**
 * @module Semaphore
 */

import { KyselySemaphoreAdapter } from "@/semaphore/implementations/adapters/kysely-semaphore-adapter/kysely-semaphore-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselySemaphoreAdapterSettings } from "@/semaphore/implementations/adapters/kysely-semaphore-adapter/kysely-semaphore-adapter.js";

/**
 * Settings for {@link kyselySemaphoreProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/kysely-semaphore-adapter"`
 * @group Implementations
 */
export type KyselySemaphoreProviderSettings =
    EnhancerSetting<KyselySemaphoreAdapter> &
        ToTokenDeps<Pick<KyselySemaphoreAdapterSettings, "database">> &
        Omit<KyselySemaphoreAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselySemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/kysely-semaphore-adapter"`
 * @group Implementations
 */
export type KyselySemaphoreExports = {
    kyselySemaphore: KyselySemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link KyselySemaphoreAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselySemaphore` token.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/kysely-semaphore-adapter"`
 * @group Implementations
 */
export function kyselySemaphoreProvider(
    settings: KyselySemaphoreProviderSettings,
): ProviderFactory<KyselySemaphoreExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselySemaphore: container.registerFactory({
                label: KyselySemaphoreAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselySemaphoreAdapter({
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
