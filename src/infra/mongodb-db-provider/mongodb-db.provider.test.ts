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
import { mongodbDbProvider } from "@/infra/mongodb-db-provider/_module-exports.js";
import { mongodbProvider } from "@/infra/mongodb-provider/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbDbProvider",
    { tags: ["Mongodb", "Implementations"] },
    () => {
        const server = new MongodbServer();
        let container: Container;

        beforeAll(async () => {
            await server.init();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should resolve the database from the MongoDB client",
            async () => {
                const { mongodb } = container.registerProvider(
                    mongodbProvider({
                        url: server.getSettings().url,
                        directConnection: true,
                    }),
                );
                const { mongodbDb } = container.registerProvider(
                    mongodbDbProvider({
                        mongodb,
                        databaseName: "test",
                    }),
                );

                await container.init();

                const database = container.resolveOrFail(mongodbDb);
                const collection = database.collection("items");
                await collection.insertOne({ value: 1 });

                expect(await collection.findOne({ value: 1 })).toMatchObject({
                    value: 1,
                });

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
