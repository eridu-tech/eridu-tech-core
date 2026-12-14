import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { RedisSemaphoreAdapter } from "@/semaphore/implementations/adapters/redis-semaphore-adapter/_module-exports.js";
import { redisSemaphoreProvider } from "@/semaphore/implementations/adapters/redis-semaphore-provider/_module-exports.js";

describe(
    "function: redisSemaphoreProvider",
    { tags: ["Memory", "Implementations", "Semaphore"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Redis semaphore adapter", async () => {
            const client = new Redis({ lazyConnect: true });
            const databaseToken = container.registerValue({
                label: "redis",
                value: client,
            });
            const { redisSemaphore } = container.registerProvider(
                redisSemaphoreProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(redisSemaphore);

            expect(adapter).toBeInstanceOf(RedisSemaphoreAdapter);

            await container.deInit();
            client.disconnect();
        });
    },
);
