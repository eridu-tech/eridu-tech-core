import { MongoClient } from "mongodb";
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
    MongodbEventBusAdapter,
    mongodbEventBusProvider,
} from "@/event-bus/implementations/adapters/mongodb-event-bus-adapter/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbEventBusProvider",
    { tags: ["Mongodb", "Implementations", "EventBus"] },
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
            "Should register and resolve a MongoDB event bus adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const serdeToken = container.registerValue({
                    label: "serde",
                    value: new SuperJsonSerde(),
                });
                const executionContextToken =
                    diToken<IExecutionContext>("executionContext");
                const transactionContextToken =
                    diToken<ITransactionHooks>("transactionContext");
                const { mongodbEventBus } = container.registerProvider(
                    mongodbEventBusProvider({
                        database: databaseToken,
                        serde: serdeToken,
                        executionContext: executionContextToken,
                        transactionContext: transactionContextToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbEventBus);
                await adapter.dispatch("event", { value: 1 });

                expect(adapter).toBeInstanceOf(MongodbEventBusAdapter);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
