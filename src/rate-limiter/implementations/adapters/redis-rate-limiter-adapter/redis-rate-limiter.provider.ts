/**
 * @module RateLimiter
 */

import { RedisRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-adapter/redis-rate-limiter-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisRateLimiterAdapterSettings } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-adapter/redis-rate-limiter-adapter.js";

/**
 * Settings for {@link redisRateLimiterProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/redis-rate-limiter-adapter"`
 * @group Implementations
 */
export type RedisRateLimiterProviderSettings =
    EnhancerSetting<RedisRateLimiterAdapter> &
        ToTokenDeps<Pick<RedisRateLimiterAdapterSettings, "database">> &
        Omit<RedisRateLimiterAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/redis-rate-limiter-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/rate-limiter/redis-rate-limiter-adapter"`
 * @group Implementations
 */
export function redisRateLimiterProvider(
    settings: RedisRateLimiterProviderSettings,
): ProviderFactory<RedisRateLimiterExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisRateLimiter: container.registerFactory({
                label: RedisRateLimiterAdapter.name,
                enhance,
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
