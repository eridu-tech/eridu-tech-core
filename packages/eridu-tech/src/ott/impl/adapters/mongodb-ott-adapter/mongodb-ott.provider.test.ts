import { MongoClient } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    MongodbOttAdapter,
    mongodbOttProvider,
} from "@/ott/impl/adapters/mongodb-ott-adapter/_module-exports.js";
import { createOttAdapterCreateSettings } from "@/ott/impl/test-utilities/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe("function: mongodbOttProvider", { tags: ["Mongodb", "Impl", "Ott"] }, () => {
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
        "Should register and resolve a MongoDB ott adapter",
        async () => {
            const databaseToken = container.registerValue({
                label: "mongodb",
                value: client.db("test"),
            });
            const { mongodbOtt } = container.registerProvider(
                mongodbOttProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(mongodbOtt);
            const settings = createOttAdapterCreateSettings();
            await adapter.create(settings);

            expect(adapter).toBeInstanceOf(MongodbOttAdapter);
            expect(
                await adapter.verify({
                    recipient: settings.recipient,
                    purpose: settings.purpose,
                    codeHash: settings.codeHash,
                }),
            ).toEqual({
                recipient: settings.recipient,
                purpose: settings.purpose,
                consumed: true,
                attempts: 0,
                maxAttempt: settings.maxAttempt,
                expiresAt: settings.expiresAt,
            });

            await container.deInit();
        },
        timeout.toMilliseconds(),
    );
});
