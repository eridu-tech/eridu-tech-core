import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { RedisRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-adapter/_module-exports.js";
import { redisRateLimiterProvider } from "@/rate-limiter/implementations/adapters/redis-rate-limiter-provider/_module-exports.js";

describe(
    "function: redisRateLimiterProvider",
    { tags: ["Memory", "Implementations", "RateLimiter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Redis rate limiter adapter", async () => {
            const client = new Redis({ lazyConnect: true });
            const databaseToken = container.registerValue({
                label: "redis",
                value: client,
            });
            const { redisRateLimiter } = container.registerProvider(
                redisRateLimiterProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(redisRateLimiter);

            expect(adapter).toBeInstanceOf(RedisRateLimiterAdapter);

            await container.deInit();
            client.disconnect();
        });
    },
);
