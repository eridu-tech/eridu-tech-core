/**
 * @module RateLimiter
 */

import { RedisRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-adapter/redis-rate-limiter-adapter.js";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisRateLimiterAdapterSettings } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-adapter/redis-rate-limiter-adapter.js";

/**
 * Settings for {@link redisRateLimiterProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type RedisRateLimiterProviderSettings = WithTokenDeps<
    RedisRateLimiterAdapterSettings,
    "database"
>;

/**
 * The tokens exposed by {@link redisRateLimiterProvider}.
 *
 * @group Implementations
 */
export type RedisRateLimiterExports = {
    redisRateLimiter: RedisRateLimiterAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link RedisRateLimiterAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisRateLimiter` token.
 *
 * @group Implementations
 */
export function redisRateLimiterProvider(
    settings: RedisRateLimiterProviderSettings,
): ProviderFactory<RedisRateLimiterExports> {
    const { database, ...rest } = settings;
    return (container) => {
        return {
            redisRateLimiter: container.registerFactory({
                label: RedisRateLimiterAdapter.name,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisRateLimiterAdapter({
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
