import { RedisContainer } from "@testcontainers/redis";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { redisProvider } from "@/infra/redis-provider/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: redisProvider",
    { tags: ["Redis", "Implementations"] },
    () => {
        let startedContainer: StartedRedisContainer;
        let container: Container;

        beforeAll(async () => {
            startedContainer = await new RedisContainer("redis:7.4.2").start();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await startedContainer.stop();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should resolve a connected Redis client",
            async () => {
                const { redis } = container.registerProvider(
                    redisProvider({
                        host: startedContainer.getHost(),
                        port: startedContainer.getPort(),
                    }),
                );

                await container.init();

                const client = container.resolveOrFail(redis);
                await client.set("key", "value");

                expect(await client.get("key")).toBe("value");

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
