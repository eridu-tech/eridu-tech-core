/**
 * @module CircuitBreaker
 */

import { KyselyCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/kysely-circuit-breaker-adapter/kysely-circuit-breaker-adapter.js";

import type { KyselyCircuitBreakerAdapterSettings } from "@/circuit-breaker/implementations/adapters/kysely-circuit-breaker-adapter/kysely-circuit-breaker-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link kyselyCircuitBreakerProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter"`
 * @group Implementations
 */
export type KyselyCircuitBreakerProviderSettings =
    EnhancerSetting<KyselyCircuitBreakerAdapter> &
        ToTokenDeps<Pick<KyselyCircuitBreakerAdapterSettings, "database">> &
        Omit<KyselyCircuitBreakerAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselyCircuitBreakerProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter"`
 * @group Implementations
 */
export type KyselyCircuitBreakerExports = {
    kyselyCircuitBreaker: KyselyCircuitBreakerAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link KyselyCircuitBreakerAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyCircuitBreaker` token.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter"`
 * @group Implementations
 */
export function kyselyCircuitBreakerProvider(
    settings: KyselyCircuitBreakerProviderSettings,
): ProviderFactory<KyselyCircuitBreakerExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyCircuitBreaker: container.registerFactory({
                label: KyselyCircuitBreakerAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyCircuitBreakerAdapter({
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
