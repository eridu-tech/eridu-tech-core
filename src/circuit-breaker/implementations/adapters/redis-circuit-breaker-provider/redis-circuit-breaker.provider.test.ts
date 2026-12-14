import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { RedisCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/redis-circuit-breaker-adapter/_module-exports.js";
import { redisCircuitBreakerProvider } from "@/circuit-breaker/implementations/adapters/redis-circuit-breaker-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: redisCircuitBreakerProvider",
    { tags: ["Memory", "Implementations", "CircuitBreaker"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Redis circuit breaker adapter", async () => {
            const client = new Redis({ lazyConnect: true });
            const databaseToken = container.registerValue({
                label: "redis",
                value: client,
            });
            const { redisCircuitBreaker } = container.registerProvider(
                redisCircuitBreakerProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(redisCircuitBreaker);

            expect(adapter).toBeInstanceOf(RedisCircuitBreakerAdapter);

            await container.deInit();
            client.disconnect();
        });
    },
);
