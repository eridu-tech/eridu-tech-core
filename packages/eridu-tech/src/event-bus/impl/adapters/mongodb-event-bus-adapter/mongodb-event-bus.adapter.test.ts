import { randomUUID } from "node:crypto";

import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { MongoClient } from "mongodb";
import {
    describe,
    test,
    beforeEach,
    afterEach,
    expect,
    vi,
    beforeAll,
    afterAll,
} from "vite-plus/test";

import { MongodbEventBusAdapter } from "@/event-bus/impl/adapters/mongodb-event-bus-adapter/mongodb-event-bus.adapter.js";
import { withEventBusPrefix } from "@/event-bus/impl/plugins/_module-exports.js";
import {
    eventBusAdapterExecutionContextTestSuite,
    eventBusAdapterTestSuite,
} from "@/event-bus/impl/test-utilities/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { withPlugin } from "@/middleware/impl/core/_module-exports.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/impl/adapters/kysely-transaction-adapter/kysely-transaction.adapter.js";
import { MongodbTransactionAdapter } from "@/transaction-context/impl/adapters/mongodb-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type {
    BaseEvent,
    EventListenerFn,
} from "@/event-bus/contracts/event-bus-adapter.contract.js";
import type { EventWithContext } from "@/event-bus/impl/adapters/_shared/event-with-context.js";
import type { ITransactionData } from "@/transaction-context/impl/core/_module-exports.js";
import type { ClientSession, Db } from "mongodb";

const timeout = TimeSpan.fromMinutes(2);
const dispatchDelay = TimeSpan.fromMilliseconds(500);
describe(
    "class: MongodbEventBusAdapter",
    { tags: ["Mongodb", "Adapters", "Impl", "EventBus"] },
    () => {
        const mongodbServer = new MongodbServer();
        let client: MongoClient;
        let database: Db;
        let collectionName: string;
        let adapter: MongodbEventBusAdapter;
        const serde = new SuperJsonSerdeAdapter();
        const executionContext = new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        });

        beforeAll(async () => {
            await mongodbServer.init();
            client = new MongoClient(mongodbServer.getSettings().url, {
                directConnection: true,
            });
            await client.connect();
        }, timeout.toMilliseconds());
        beforeEach(async () => {
            database = client.db(`database_${randomUUID()}`);
            collectionName = randomUUID();
            adapter = withPlugin(
                new MongodbEventBusAdapter({
                    database,
                    serde,
                    collectionName,
                    executionContext,
                }),
                withEventBusPrefix(randomUUID()),
            );
            await adapter.init();
        });
        afterEach(async () => {
            await adapter.deInit();
            await database.dropDatabase();
        });
        afterAll(async () => {
            await client.close();
            await mongodbServer.deInit();
        }, timeout.toMilliseconds());
        eventBusAdapterTestSuite({
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
            excludeEventsBeforeListenerTests: true,
        });
        eventBusAdapterExecutionContextTestSuite({
            executionContext,
            serde,
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
            delayBuffer: dispatchDelay,
        });

        describe("method: init", () => {
            test("Should not throw when called multiple times in a row", async () => {
                await expect(adapter.init()).resolves.toBeUndefined();
                await expect(adapter.init()).resolves.toBeUndefined();
            });
        });

        describe("method: addListener, dispatch", () => {
            let prefixlessAdapter: MongodbEventBusAdapter;
            beforeEach(async () => {
                prefixlessAdapter = new MongodbEventBusAdapter({
                    database,
                    serde,
                    collectionName,
                });
                await prefixlessAdapter.init();
            });
            afterEach(async () => {
                await prefixlessAdapter.deInit();
            });

            test("Should support an empty event name", { tags: ["Flaky"] }, async () => {
                const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();

                await prefixlessAdapter.addListener("", listenerFn);
                await prefixlessAdapter.dispatch("", { type: "event" });

                await delay(dispatchDelay);
                expect(listenerFn).toHaveBeenCalledTimes(1);
                expect(listenerFn).toHaveBeenCalledWith({ type: "event" });
            });

            test(
                "Should deliver events inserted directly into the collection",
                { tags: ["Flaky"] },
                async () => {
                    const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                    await prefixlessAdapter.addListener("event", listenerFn);

                    await database.collection(collectionName).insertOne({
                        eventName: "event",
                        eventData: serde.serialize<EventWithContext>({
                            event: { type: "event" },
                            context: [],
                        }),
                    });

                    await delay(dispatchDelay);
                    expect(listenerFn).toHaveBeenCalledTimes(1);
                    expect(listenerFn).toHaveBeenCalledWith({ type: "event" });
                },
            );

            test(
                "Should not deliver documents inserted into another collection",
                { tags: ["Flaky"] },
                async () => {
                    const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                    await prefixlessAdapter.addListener("event", listenerFn);

                    await database.collection(`other_${randomUUID()}`).insertOne({
                        eventName: "event",
                        eventData: serde.serialize<EventWithContext>({
                            event: { type: "event" },
                            context: [],
                        }),
                    });

                    await delay(dispatchDelay);
                    expect(listenerFn).not.toHaveBeenCalled();
                },
            );

            test(
                "Should deliver events between separate adapters",
                { tags: ["Flaky"] },
                async () => {
                    const publishingAdapter = new MongodbEventBusAdapter({
                        database,
                        serde,
                        collectionName,
                    });
                    await publishingAdapter.init();
                    try {
                        const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                        await prefixlessAdapter.addListener("event", listenerFn);

                        await publishingAdapter.dispatch("event", {
                            type: "event",
                        });

                        await delay(dispatchDelay);
                        expect(listenerFn).toHaveBeenCalledTimes(1);
                        expect(listenerFn).toHaveBeenCalledWith({ type: "event" });
                    } finally {
                        await publishingAdapter.deInit();
                    }
                },
            );
        });

        describe("method: deInit", () => {
            test("Should not throw when called multiple times", async () => {
                await adapter.deInit();

                await expect(adapter.deInit()).resolves.toBeUndefined();
            });

            test(
                "Should not call listeners when events are dispatched after deInit",
                { tags: ["Flaky"] },
                async () => {
                    const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                    await adapter.addListener("event", listenerFn);

                    await adapter.deInit();
                    await adapter.dispatch("event", { type: "event" });

                    await delay(dispatchDelay);
                    expect(listenerFn).not.toHaveBeenCalled();
                },
            );
        });

        describe("Transaction tests:", () => {
            describe("Transaction aware tests:", () => {
                let transactionContext: TransactionContext<Db, ClientSession>;
                let trxAdapter: MongodbEventBusAdapter;

                beforeEach(async () => {
                    transactionContext = new TransactionContext<Db, ClientSession>({
                        token: contextToken<ITransactionData<ClientSession>>("mongodb"),
                        adapter: new MongodbTransactionAdapter({
                            client,
                            database,
                        }),
                        executionContext: new ExecutionContext({
                            adapter: new AlsExecutionContextAdapter(),
                        }),
                    });
                    trxAdapter = new MongodbEventBusAdapter({
                        database: transactionContext,
                        serde,
                        collectionName,
                    });
                    await trxAdapter.init();
                });
                afterEach(async () => {
                    await trxAdapter.deInit();
                });

                test(
                    "Should not insert events when the transaction fails",
                    { tags: ["Flaky"] },
                    async () => {
                        const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                        await trxAdapter.addListener("eventA", listenerFn);

                        try {
                            await transactionContext.run({
                                scope: async () => {
                                    await trxAdapter.dispatch("eventA", {
                                        data: "A",
                                    });
                                    throw new Error("Transaction failed");
                                },
                            });
                        } catch {
                            /* EMPTY */
                        }

                        await delay(dispatchDelay);
                        expect(listenerFn).not.toHaveBeenCalled();
                        expect(await database.collection(collectionName).countDocuments()).toBe(0);
                    },
                );

                test(
                    "Should insert events when the transaction commits",
                    { tags: ["Flaky"] },
                    async () => {
                        const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                        await trxAdapter.addListener("eventA", listenerFn);

                        await transactionContext.run({
                            scope: async () => {
                                await trxAdapter.dispatch("eventA", {
                                    data: "A",
                                });
                            },
                        });

                        await delay(dispatchDelay);
                        expect(listenerFn).toHaveBeenCalledTimes(1);
                        expect(listenerFn).toHaveBeenCalledWith({ data: "A" });
                        expect(await database.collection(collectionName).countDocuments()).toBe(1);
                    },
                );
            });
            describe("afterCommit tests:", () => {
                let sqliteDatabase: InstanceType<typeof Sqlite>;
                let transactionContext: TransactionContext<Kysely<unknown>, Kysely<unknown>>;
                let trxAwareAdapter: MongodbEventBusAdapter;

                beforeEach(async () => {
                    sqliteDatabase = new Sqlite(":memory:");
                    transactionContext = new TransactionContext({
                        token: contextToken<ITransactionData<Kysely<unknown>>>("kysely"),
                        adapter: new KyselyTransactionAdapter({
                            database: new Kysely({
                                dialect: new SqliteDialect({
                                    database: sqliteDatabase,
                                }),
                            }),
                        }),
                        executionContext: new ExecutionContext({
                            adapter: new AlsExecutionContextAdapter(),
                        }),
                    });
                    trxAwareAdapter = new MongodbEventBusAdapter({
                        database,
                        serde,
                        collectionName,
                        transactionHooks: transactionContext,
                    });
                    await trxAwareAdapter.init();
                });
                afterEach(async () => {
                    sqliteDatabase.close();
                    await trxAwareAdapter.deInit();
                });

                test("Should not dispatch when the transaction fails", async () => {
                    const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                    await trxAwareAdapter.addListener("eventA", listenerFn);

                    try {
                        await transactionContext.run({
                            scope: async () => {
                                await trxAwareAdapter.dispatch("eventA", {
                                    data: "A",
                                });
                                throw new Error("Transaction failed");
                            },
                        });
                    } catch {
                        /* EMPTY */
                    }

                    expect(listenerFn).not.toHaveBeenCalled();
                });

                test(
                    "Should dispatch only after the transaction commits",
                    { tags: ["Flaky"] },
                    async () => {
                        const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                        await trxAwareAdapter.addListener("eventA", listenerFn);

                        const callsInsideScope: Array<number> = [];

                        await transactionContext.run({
                            scope: async () => {
                                await trxAwareAdapter.dispatch("eventA", {
                                    data: "A",
                                });
                                callsInsideScope.push(listenerFn.mock.calls.length);
                            },
                        });

                        expect(callsInsideScope).toEqual([0]);
                        await delay(dispatchDelay);
                        expect(listenerFn).toHaveBeenCalledTimes(1);
                        expect(listenerFn).toHaveBeenCalledWith({ data: "A" });
                    },
                );

                test(
                    "Should dispatch immediately when there is no active transaction",
                    { tags: ["Flaky"] },
                    async () => {
                        const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                        await trxAwareAdapter.addListener("eventA", listenerFn);

                        await trxAwareAdapter.dispatch("eventA", { data: "A" });

                        await delay(dispatchDelay);
                        expect(listenerFn).toHaveBeenCalledTimes(1);
                        expect(listenerFn).toHaveBeenCalledWith({ data: "A" });
                    },
                );
            });
        });
    },
);
