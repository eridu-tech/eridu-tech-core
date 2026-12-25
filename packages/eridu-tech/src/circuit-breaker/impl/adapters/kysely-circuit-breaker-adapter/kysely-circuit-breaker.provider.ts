import { KyselyCircuitBreakerAdapter } from "@/circuit-breaker/impl/adapters/kysely-circuit-breaker-adapter/kysely-circuit-breaker.adapter.js";

import type { KyselyCircuitBreakerAdapterSettings } from "@/circuit-breaker/impl/adapters/kysely-circuit-breaker-adapter/kysely-circuit-breaker.adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link kyselyCircuitBreakerProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type KyselyCircuitBreakerProviderSettings = EnhancerSetting<KyselyCircuitBreakerAdapter> &
    ToTokenDeps<Pick<KyselyCircuitBreakerAdapterSettings, "database">> &
    Omit<KyselyCircuitBreakerAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselyCircuitBreakerProvider}.
 */
export type KyselyCircuitBreakerExports = {
    /**
     * The registered {@link KyselyCircuitBreakerAdapter} instance.
     */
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
