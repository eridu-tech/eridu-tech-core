import { MongoClient } from "mongodb";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { MongodbCacheAdapter } from "@/cache/implementations/adapters/mongodb-cache-adapter/_module-exports.js";
import { mongodbCacheProvider } from "@/cache/implementations/adapters/mongodb-cache-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbCacheProvider",
    { tags: ["Mongodb", "Implementations", "Cache"] },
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
            "Should register and resolve a MongoDB cache adapter",
            async () => {
                const serdeToken = container.registerValue({
                    label: "serde",
                    value: new SuperJsonSerde(),
                });
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbCache } = container.registerProvider(
                    mongodbCacheProvider<number>({
                        database: databaseToken,
                        serde: serdeToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbCache);
                await adapter.put("key", 1, null);

                expect(adapter).toBeInstanceOf(MongodbCacheAdapter);
                expect(await adapter.get("key")).toBe(1);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
