/**
 * @module SharedLock
 */

import { MongodbSharedLockAdapter } from "@/shared-lock/implementations/adapters/mongodb-shared-lock-adapter/mongodb-shared-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbSharedLockAdapterSettings } from "@/shared-lock/implementations/adapters/mongodb-shared-lock-adapter/mongodb-shared-lock-adapter.js";

/**
 * Settings for {@link mongodbSharedLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/mongodb-shared-lock-adapter"`
 * @group Implementations
 */
export type MongodbSharedLockProviderSettings =
    EnhancerSetting<MongodbSharedLockAdapter> &
        ToTokenDeps<Pick<MongodbSharedLockAdapterSettings, "database">> &
        Omit<MongodbSharedLockAdapterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbSharedLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/mongodb-shared-lock-adapter"`
 * @group Implementations
 */
export type MongodbSharedLockExports = {
    mongodbSharedLock: MongodbSharedLockAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link MongodbSharedLockAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbSharedLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/mongodb-shared-lock-adapter"`
 * @group Implementations
 */
export function mongodbSharedLockProvider(
    settings: MongodbSharedLockProviderSettings,
): ProviderFactory<MongodbSharedLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbSharedLock: container.registerFactory({
                label: MongodbSharedLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbSharedLockAdapter({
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
