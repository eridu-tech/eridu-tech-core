import { Redis } from "ioredis";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { RedisOptions } from "ioredis";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

export function redisProvider(
    settings: RedisOptions = {},
): ProviderFactory<{ redis: Redis }> {
    return defineProviderFactory((container) => {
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
    });
}
