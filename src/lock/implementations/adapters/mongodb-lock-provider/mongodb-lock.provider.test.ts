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
import { MongodbLockAdapter } from "@/lock/implementations/adapters/mongodb-lock-adapter/_module-exports.js";
import { mongodbLockProvider } from "@/lock/implementations/adapters/mongodb-lock-provider/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbLockProvider",
    { tags: ["Mongodb", "Implementations", "Lock"] },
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
            "Should register and resolve a MongoDB lock adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbLock } = container.registerProvider(
                    mongodbLockProvider({
                        database: databaseToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbLock);

                expect(adapter).toBeInstanceOf(MongodbLockAdapter);
                expect(await adapter.acquire("key", "lockId", null)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
