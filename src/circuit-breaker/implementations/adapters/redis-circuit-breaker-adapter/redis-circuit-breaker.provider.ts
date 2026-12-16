/**
 * @module CircuitBreaker
 */

import { RedisCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/redis-circuit-breaker-adapter/redis-circuit-breaker-adapter.js";

import type { RedisCircuitBreakerAdapterSettings } from "@/circuit-breaker/implementations/adapters/redis-circuit-breaker-adapter/redis-circuit-breaker-adapter.js";
import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link redisCircuitBreakerProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/redis-circuit-breaker-adapter"`
 * @group Implementations
 */
export type RedisCircuitBreakerProviderSettings =
    EnhancerSetting<RedisCircuitBreakerAdapter> &
        ToTokenDeps<Pick<RedisCircuitBreakerAdapterSettings, "database">> &
        Omit<RedisCircuitBreakerAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisCircuitBreakerProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/redis-circuit-breaker-adapter"`
 * @group Implementations
 */
export type RedisCircuitBreakerExports = {
    redisCircuitBreaker: RedisCircuitBreakerAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link RedisCircuitBreakerAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisCircuitBreaker` token.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/redis-circuit-breaker-adapter"`
 * @group Implementations
 */
export function redisCircuitBreakerProvider(
    settings: RedisCircuitBreakerProviderSettings,
): ProviderFactory<RedisCircuitBreakerExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisCircuitBreaker: container.registerFactory({
                label: RedisCircuitBreakerAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisCircuitBreakerAdapter({
                        database: deps.database,
                        ...rest,
                    });
                },
                onAfterInit: (adapter) => {
                    adapter.init();
                },
            }),
        };
    };
}
