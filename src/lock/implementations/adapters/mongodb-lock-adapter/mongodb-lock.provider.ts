/**
 * @module Lock
 */

import { MongodbLockAdapter } from "@/lock/implementations/adapters/mongodb-lock-adapter/mongodb-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbLockAdapterSettings } from "@/lock/implementations/adapters/mongodb-lock-adapter/mongodb-lock-adapter.js";

/**
 * Settings for {@link mongodbLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/lock/mongodb-lock-adapter"`
 * @group Implementations
 */
export type MongodbLockProviderSettings = ToTokenDeps<
    Pick<MongodbLockAdapterSettings, "database">
> &
    Omit<MongodbLockAdapterSettings, "database"> &
    EnhancerSetting<MongodbLockAdapter>;

/**
 * The tokens exposed by {@link mongodbLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/mongodb-lock-adapter"`
 * @group Implementations
 */
export type MongodbLockExports = {
    mongodbLock: MongodbLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbLockAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/mongodb-lock-adapter"`
 * @group Implementations
 */
export function mongodbLockProvider(
    settings: MongodbLockProviderSettings,
): ProviderFactory<MongodbLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbLock: container.registerFactory({
                label: MongodbLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbLockAdapter({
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
