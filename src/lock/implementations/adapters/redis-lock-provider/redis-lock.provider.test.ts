import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { RedisLockAdapter } from "@/lock/implementations/adapters/redis-lock-adapter/_module-exports.js";
import { redisLockProvider } from "@/lock/implementations/adapters/redis-lock-provider/_module-exports.js";

describe(
    "function: redisLockProvider",
    { tags: ["Memory", "Implementations", "Lock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Redis lock adapter", async () => {
            const client = new Redis({ lazyConnect: true });
            const databaseToken = container.registerValue({
                label: "redis",
                value: client,
            });
            const { redisLock } = container.registerProvider(
                redisLockProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(redisLock);

            expect(adapter).toBeInstanceOf(RedisLockAdapter);

            await container.deInit();
            client.disconnect();
        });
    },
);
