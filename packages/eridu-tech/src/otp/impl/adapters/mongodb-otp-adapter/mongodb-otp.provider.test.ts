import { MongoClient } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    MongodbOtpAdapter,
    mongodbOtpProvider,
} from "@/otp/impl/adapters/mongodb-otp-adapter/_module-exports.js";
import { createOtpAdapterCreateSettings } from "@/otp/impl/test-utilities/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe("function: mongodbOtpProvider", { tags: ["Mongodb", "Impl", "Otp"] }, () => {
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
        "Should register and resolve a MongoDB otp adapter",
        async () => {
            const databaseToken = container.registerValue({
                label: "mongodb",
                value: client.db("test"),
            });
            const { mongodbOtp } = container.registerProvider(
                mongodbOtpProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(mongodbOtp);
            const settings = createOtpAdapterCreateSettings();
            await adapter.create(settings);

            expect(adapter).toBeInstanceOf(MongodbOtpAdapter);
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
