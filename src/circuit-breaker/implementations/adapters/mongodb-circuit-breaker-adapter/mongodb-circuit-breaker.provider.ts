/**
 * @module CircuitBreaker
 */

import { MongodbCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/mongodb-circuit-breaker-adapter/mongodb-circuit-breaker-adapter.js";

import type { MongodbCircuitBreakerAdapterSettings } from "@/circuit-breaker/implementations/adapters/mongodb-circuit-breaker-adapter/mongodb-circuit-breaker-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbCircuitBreakerProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter"`
 * @group Implementations
 */
export type MongodbCircuitBreakerProviderSettings =
    EnhancerSetting<MongodbCircuitBreakerAdapter> &
        ToTokenDeps<Pick<MongodbCircuitBreakerAdapterSettings, "database">> &
        Omit<MongodbCircuitBreakerAdapterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbCircuitBreakerProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter"`
 * @group Implementations
 */
export type MongodbCircuitBreakerExports = {
    mongodbCircuitBreaker: MongodbCircuitBreakerAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link MongodbCircuitBreakerAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbCircuitBreaker` token.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter"`
 * @group Implementations
 */
export function mongodbCircuitBreakerProvider(
    settings: MongodbCircuitBreakerProviderSettings,
): ProviderFactory<MongodbCircuitBreakerExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbCircuitBreaker: container.registerFactory({
                label: MongodbCircuitBreakerAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbCircuitBreakerAdapter({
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
