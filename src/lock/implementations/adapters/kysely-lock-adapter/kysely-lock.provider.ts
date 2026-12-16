/**
 * @module Lock
 */

import { KyselyLockAdapter } from "@/lock/implementations/adapters/kysely-lock-adapter/kysely-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselyLockAdapterSettings } from "@/lock/implementations/adapters/kysely-lock-adapter/kysely-lock-adapter.js";

/**
 * Settings for {@link kyselyLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/lock/kysely-lock-adapter"`
 * @group Implementations
 */
export type KyselyLockProviderSettings = ToTokenDeps<
    Pick<KyselyLockAdapterSettings, "database">
> &
    Omit<KyselyLockAdapterSettings, "database"> &
    EnhancerSetting<KyselyLockAdapter>;

/**
 * The tokens exposed by {@link kyselyLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/kysely-lock-adapter"`
 * @group Implementations
 */
export type KyselyLockExports = {
    kyselyLock: KyselyLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link KyselyLockAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/kysely-lock-adapter"`
 * @group Implementations
 */
export function kyselyLockProvider(
    settings: KyselyLockProviderSettings,
): ProviderFactory<KyselyLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyLock: container.registerFactory({
                label: KyselyLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyLockAdapter({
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
