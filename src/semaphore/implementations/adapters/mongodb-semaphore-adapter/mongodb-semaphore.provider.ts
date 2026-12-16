/**
 * @module Semaphore
 */

import { MongodbSemaphoreAdapter } from "@/semaphore/implementations/adapters/mongodb-semaphore-adapter/mongodb-semaphore-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbSemaphoreAdapterSettings } from "@/semaphore/implementations/adapters/mongodb-semaphore-adapter/mongodb-semaphore-adapter.js";

/**
 * Settings for {@link mongodbSemaphoreProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/mongodb-semaphore-adapter"`
 * @group Implementations
 */
export type MongodbSemaphoreProviderSettings =
    EnhancerSetting<MongodbSemaphoreAdapter> &
        ToTokenDeps<Pick<MongodbSemaphoreAdapterSettings, "database">> &
        Omit<MongodbSemaphoreAdapterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbSemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/mongodb-semaphore-adapter"`
 * @group Implementations
 */
export type MongodbSemaphoreExports = {
    mongodbSemaphore: MongodbSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbSemaphoreAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbSemaphore` token.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/mongodb-semaphore-adapter"`
 * @group Implementations
 */
export function mongodbSemaphoreProvider(
    settings: MongodbSemaphoreProviderSettings,
): ProviderFactory<MongodbSemaphoreExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbSemaphore: container.registerFactory({
                label: MongodbSemaphoreAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbSemaphoreAdapter({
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
