import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { diToken } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import {
    RedisEventBusAdapter,
    redisEventBusProvider,
} from "@/event-bus/implementations/adapters/redis-event-bus-adapter/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: redisEventBusProvider",
    { tags: ["Redis", "Implementations", "EventBus"] },
    () => {
        let startedContainer: StartedRedisContainer;
        let client: Redis;
        let container: Container;

        beforeAll(async () => {
            startedContainer = await new RedisContainer("redis:7.4.2").start();
            client = new Redis(startedContainer.getConnectionUrl());
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await client.quit();
            await startedContainer.stop();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a Redis event bus adapter",
            async () => {
                const clientToken = container.registerValue({
                    label: "redis",
                    value: client,
                });
                const serdeToken = container.registerValue({
                    label: "serde",
                    value: new SuperJsonSerde(),
                });
                const executionContextToken =
                    diToken<IExecutionContext>("executionContext");
                const transactionContextToken =
                    diToken<ITransactionHooks>("transactionContext");
                const { redisEventBus } = container.registerProvider(
                    redisEventBusProvider({
                        client: clientToken,
                        serde: serdeToken,
                        executionContext: executionContextToken,
                        transactionContext: transactionContextToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(redisEventBus);
                await adapter.dispatch("event", { value: 1 });

                expect(adapter).toBeInstanceOf(RedisEventBusAdapter);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
