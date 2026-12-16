import { Redis } from "ioredis";

import type { RedisOptions } from "ioredis";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link redisProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-provider"`
 * @group Implementations
 */
export type RedisProviderSettings = RedisOptions;

/**
 * The tokens exposed by {@link redisProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-provider"`
 * @group Implementations
 */
export type RedisExports = {
    redis: Redis;
};

/**
 * Creates a provider factory that registers a Redis client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redis` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-provider"`
 * @group Implementations
 */
export function redisProvider(
    settings: RedisProviderSettings = {},
): ProviderFactory<RedisExports> {
    return (container) => {
        return {
            redis: container.registerValue({
                label: Redis.name,
                value: new Redis({ ...settings, lazyConnect: true }),
                onAfterInit: async (redis) => {
                    await redis.connect();
                },
                onBeforeDeInit: async (redis) => {
                    await redis.quit();
                },
            }),
        };
    };
}
