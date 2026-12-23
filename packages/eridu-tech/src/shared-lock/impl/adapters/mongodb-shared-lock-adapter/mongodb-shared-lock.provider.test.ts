import { MongoClient } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    MongodbSharedLockAdapter,
    mongodbSharedLockProvider,
} from "@/shared-lock/impl/adapters/mongodb-shared-lock-adapter/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbSharedLockProvider",
    { tags: ["Mongodb", "Implementations", "SharedLock"] },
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
            "Should register and resolve a MongoDB shared lock adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbSharedLock } = container.registerProvider(
                    mongodbSharedLockProvider({
                        database: databaseToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbSharedLock);

                expect(adapter).toBeInstanceOf(MongodbSharedLockAdapter);
                expect(await adapter.acquireWriter("key", "lockId", null)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
