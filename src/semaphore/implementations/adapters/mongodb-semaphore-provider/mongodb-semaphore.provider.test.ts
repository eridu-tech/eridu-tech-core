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
import { MongodbSemaphoreAdapter } from "@/semaphore/implementations/adapters/mongodb-semaphore-adapter/_module-exports.js";
import { mongodbSemaphoreProvider } from "@/semaphore/implementations/adapters/mongodb-semaphore-provider/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbSemaphoreProvider",
    { tags: ["Mongodb", "Implementations", "Semaphore"] },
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
            "Should register and resolve a MongoDB semaphore adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbSemaphore } = container.registerProvider(
                    mongodbSemaphoreProvider({
                        database: databaseToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbSemaphore);

                expect(adapter).toBeInstanceOf(MongodbSemaphoreAdapter);
                expect(
                    await adapter.acquire({
                        key: "key",
                        slotId: "slotId",
                        limit: 1,
                        ttl: null,
                    }),
                ).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
