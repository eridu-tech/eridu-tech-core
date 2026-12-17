/**
 * @module SharedLock
 */

import { KyselySharedLockAdapter } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/kysely-shared-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselySharedLockAdapterSettings } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/kysely-shared-lock-adapter.js";

/**
 * Settings for {@link kyselySharedLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/kysely-shared-lock-adapter"`
 * @group Implementations
 */
export type KyselySharedLockProviderSettings =
    EnhancerSetting<KyselySharedLockAdapter> &
        ToTokenDeps<Pick<KyselySharedLockAdapterSettings, "database">> &
        Omit<KyselySharedLockAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselySharedLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/kysely-shared-lock-adapter"`
 * @group Implementations
 */
export type KyselySharedLockExports = {
    kyselySharedLock: KyselySharedLockAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link KyselySharedLockAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselySharedLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/kysely-shared-lock-adapter"`
 * @group Implementations
 */
export function kyselySharedLockProvider(
    settings: KyselySharedLockProviderSettings,
): ProviderFactory<KyselySharedLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselySharedLock: container.registerFactory({
                label: KyselySharedLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselySharedLockAdapter({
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
