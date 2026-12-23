import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { mongodbDbProvider } from "@/infra/impl/adapters/mongodb-db-provider/_module-exports.js";
import { mongodbProvider } from "@/infra/impl/adapters/mongodb-provider/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe("function: mongodbDbProvider", { tags: ["Mongodb", "Implementations"] }, () => {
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
});
