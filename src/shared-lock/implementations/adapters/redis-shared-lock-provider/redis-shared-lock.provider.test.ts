import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { RedisSharedLockAdapter } from "@/shared-lock/implementations/adapters/redis-shared-lock-adapter/_module-exports.js";
import { redisSharedLockProvider } from "@/shared-lock/implementations/adapters/redis-shared-lock-provider/_module-exports.js";

describe(
    "function: redisSharedLockProvider",
    { tags: ["Memory", "Implementations", "SharedLock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Redis shared lock adapter", async () => {
            const client = new Redis({ lazyConnect: true });
            const databaseToken = container.registerValue({
                label: "redis",
                value: client,
            });
            const { redisSharedLock } = container.registerProvider(
                redisSharedLockProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(redisSharedLock);

            expect(adapter).toBeInstanceOf(RedisSharedLockAdapter);

            await container.deInit();
            client.disconnect();
        });
    },
);
