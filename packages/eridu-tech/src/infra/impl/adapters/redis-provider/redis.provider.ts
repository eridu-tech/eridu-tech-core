import { Redis } from "ioredis";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { RedisOptions } from "ioredis";

/**
 * The tokens exposed by {@link redisProvider}.
 */
export type RedisExports = {
    /**
     * Redis client created with lazy connect enabled.
     *
     * The client connects after container initialization and quits before deinitialization.
     */
    redis: Redis;
};

/**
 * Creates a provider factory that registers a Redis client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redis` token.
 */
export function redisProvider(settings: RedisOptions = {}): ProviderFactory<RedisExports> {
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
