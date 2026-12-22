import { EventEmitter } from "eventemitter3";

import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { describe, test, beforeEach, expect, vi, afterEach } from "vite-plus/test";

import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";
import {
    eventBusAdapterExecutionContextTestSuite,
    eventBusAdapterTestSuite,
} from "@/event-bus/implementations/test-utilities/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/_module-exports.js";

import type { ITransactionData } from "@/transaction-context/implementations/derivables/_module-exports.js";
import type {
    BaseEvent,
    EventListenerFn,
} from "@/event-bus/contracts/event-bus-adapter.contract.js";

describe(
    "class: MemoryEventBusAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "EventBus"] },
    () => {
        const serde = new SuperJsonSerde();
        const executionContext = new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        });
        let adapter: MemoryEventBusAdapter;
        beforeEach(() => {
            adapter = new MemoryEventBusAdapter({
                eventEmitter: new EventEmitter(),
                executionContext,
            });
        });
        eventBusAdapterTestSuite({
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
        });
        eventBusAdapterExecutionContextTestSuite({
            executionContext,
            serde,
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
        });

        describe("method: addListener, dispatch", () => {
            let prefixlessAdapter: MemoryEventBusAdapter;
            beforeEach(() => {
                prefixlessAdapter = new MemoryEventBusAdapter();
            });
            afterEach(() => {
                prefixlessAdapter.deInit();
            });

            test("Should support an empty event name", async () => {
                const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();

                await prefixlessAdapter.addListener("", listenerFn);
                await prefixlessAdapter.dispatch("", { type: "event" });

                expect(listenerFn).toHaveBeenCalledTimes(1);
                expect(listenerFn).toHaveBeenCalledWith({ type: "event" });
            });
        });

        describe("method: deInit", () => {
            test("Should not throw when called multiple times", () => {
                adapter.deInit();

                expect(() => {
                    adapter.deInit();
                }).not.throw();
            });

            test("Should not call listeners when events are dispatched after deInit", async () => {
                const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                await adapter.addListener("event", listenerFn);

                adapter.deInit();
                await adapter.dispatch("event", { type: "event" });

                expect(listenerFn).not.toHaveBeenCalled();
            });
        });

        describe("Transaction tests:", () => {
            let database: InstanceType<typeof Sqlite>;
            let transactionContext: TransactionContext<Kysely<unknown>, Kysely<unknown>>;
            let trxAwareAdapter: MemoryEventBusAdapter;

            beforeEach(() => {
                database = new Sqlite(":memory:");
                transactionContext = new TransactionContext({
                    token: contextToken<ITransactionData<Kysely<unknown>>>("kysely"),
                    adapter: new KyselyTransactionAdapter({
                        database: new Kysely({
                            dialect: new SqliteDialect({
                                database,
                            }),
                        }),
                    }),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                trxAwareAdapter = new MemoryEventBusAdapter({
                    transactionHooks: transactionContext,
                });
            });
            afterEach(() => {
                database.close();
                trxAwareAdapter.deInit();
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

            test("Should dispatch only after the transaction commits", async () => {
                const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                await trxAwareAdapter.addListener("eventA", listenerFn);

                const callsInsideScope: Array<number> = [];

                await transactionContext.run({
                    scope: async () => {
                        await trxAwareAdapter.dispatch("eventA", { data: "A" });
                        callsInsideScope.push(listenerFn.mock.calls.length);
                    },
                });

                expect(callsInsideScope).toEqual([0]);
                expect(listenerFn).toHaveBeenCalledTimes(1);
                expect(listenerFn).toHaveBeenCalledWith({ data: "A" });
            });

            test("Should dispatch immediately when there is no active transaction", async () => {
                const listenerFn = vi.fn<EventListenerFn<BaseEvent>>();
                await trxAwareAdapter.addListener("eventA", listenerFn);

                await trxAwareAdapter.dispatch("eventA", { data: "A" });

                expect(listenerFn).toHaveBeenCalledTimes(1);
                expect(listenerFn).toHaveBeenCalledWith({ data: "A" });
            });
        });
    },
);
