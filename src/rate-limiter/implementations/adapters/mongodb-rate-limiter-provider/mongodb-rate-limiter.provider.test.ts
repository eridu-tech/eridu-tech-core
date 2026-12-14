import { MongoClient } from "mongodb";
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
import { MongdobRateLimiter } from "@/rate-limiter/implementations/adapters/mongodb-rate-limiter-adapter/_module-exports.js";
import { mongodbRateLimiterProvider } from "@/rate-limiter/implementations/adapters/mongodb-rate-limiter-provider/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbRateLimiterProvider",
    { tags: ["Mongodb", "Implementations", "RateLimiter"] },
    () => {
        const server = new MongodbServer();
        let client: MongoClient;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            client = new MongoClient(server.getSettings().url, {
                directConnection: true,
            });
            await client.connect();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await client.close();
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a MongoDB rate limiter adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbRateLimiter } = container.registerProvider(
                    mongodbRateLimiterProvider({
                        database: databaseToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbRateLimiter);
                const state = await adapter.updateState("key", 1);

                expect(adapter).toBeInstanceOf(MongdobRateLimiter);
                expect(state.success).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
