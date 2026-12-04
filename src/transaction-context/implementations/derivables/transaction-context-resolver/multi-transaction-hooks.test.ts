import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";
import { MultiTransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context-resolver/multi-transaction-hooks.js";

import type { Database as SqliteDatabase } from "better-sqlite3";

import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";

type Database = {
    person: {
        id: number;
        name: string;
    };
};

describe(
    "class: MultiTransactionHooks",
    { tags: ["Memory", "Derivables", "Implementations", "TransactionContext"] },
    () => {
        let database1: SqliteDatabase;
        let database2: SqliteDatabase;
        let kysely1: Kysely<Database>;
        let kysely2: Kysely<Database>;
        let transactionContext1: TransactionContext<Kysely<Database>>;
        let transactionContext2: TransactionContext<Kysely<Database>>;
        let multiTransactionHooks: MultiTransactionHooks;

        beforeEach(async () => {
            database1 = new Sqlite(":memory:");
            database2 = new Sqlite(":memory:");
            kysely1 = new Kysely({
                dialect: new SqliteDialect({ database: database1 }),
            });
            kysely2 = new Kysely({
                dialect: new SqliteDialect({ database: database2 }),
            });

            await kysely1.schema
                .createTable("person")
                .addColumn("id", "integer", (column) => column.primaryKey())
                .addColumn("name", "varchar(255)", (column) => column.notNull())
                .execute();
            await kysely2.schema
                .createTable("person")
                .addColumn("id", "integer", (column) => column.primaryKey())
                .addColumn("name", "varchar(255)", (column) => column.notNull())
                .execute();

            const executionContext = new ExecutionContext(
                new AlsExecutionContextAdapter(),
            );
            transactionContext1 = new TransactionContext<Kysely<Database>>({
                token: contextToken<ITransactionData<Kysely<Database>>>(
                    "database1",
                ),
                adapter: new KyselyTransactionAdapter({ database: kysely1 }),
                executionContext,
            });
            transactionContext2 = new TransactionContext<Kysely<Database>>({
                token: contextToken<ITransactionData<Kysely<Database>>>(
                    "database2",
                ),
                adapter: new KyselyTransactionAdapter({ database: kysely2 }),
                executionContext,
            });
            multiTransactionHooks = new MultiTransactionHooks([
                transactionContext1,
                transactionContext2,
            ]);
        });

        afterEach(() => {
            database1.close();
            database2.close();
        });

        describe("method: beforeStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeStart(beforeStart);

                expect(beforeStart).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeStart(beforeStart, {
                    runIfNoTransaction: false,
                });

                expect(beforeStart).not.toHaveBeenCalled();
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.beforeStart(beforeStart);

                        expect(beforeStart).not.toHaveBeenCalled();
                    },
                });
            });
        });

        describe("method: afterStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterStart(afterStart);

                expect(afterStart).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterStart(afterStart, {
                    runIfNoTransaction: false,
                });

                expect(afterStart).not.toHaveBeenCalled();
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.afterStart(afterStart);

                        expect(afterStart).not.toHaveBeenCalled();
                    },
                });
            });
        });

        describe("method: beforeCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeCommit(beforeCommit);

                expect(beforeCommit).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeCommit(beforeCommit, {
                    runIfNoTransaction: false,
                });

                expect(beforeCommit).not.toHaveBeenCalled();
            });
            test("Should call the hook once when the active transaction commits", async () => {
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.beforeCommit(beforeCommit);
                    },
                });

                expect(beforeCommit).toHaveBeenCalledOnce();
            });
        });

        describe("method: afterCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterCommit(afterCommit);

                expect(afterCommit).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterCommit(afterCommit, {
                    runIfNoTransaction: false,
                });

                expect(afterCommit).not.toHaveBeenCalled();
            });
            test("Should call the hook once after the active transaction commits", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext1.run({
                    scope: async () => {
                        await transactionContext1.current
                            .insertInto("person")
                            .values({ id: 1, name: "eridu" })
                            .execute();
                        await multiTransactionHooks.afterCommit(afterCommit);
                    },
                });

                expect(afterCommit).toHaveBeenCalledOnce();
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
            });
            test("Should call the hook once per active transaction", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext1.run({
                    scope: async () => {
                        await transactionContext2.run({
                            scope: async () => {
                                await multiTransactionHooks.afterCommit(
                                    afterCommit,
                                );
                            },
                        });
                    },
                });

                expect(afterCommit).toHaveBeenCalledTimes(2);
            });
        });

        describe("method: beforeAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const beforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeAbort(beforeAbort);

                expect(beforeAbort).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const beforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.beforeAbort(beforeAbort, {
                    runIfNoTransaction: false,
                });

                expect(beforeAbort).not.toHaveBeenCalled();
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                const beforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await expect(
                    transactionContext1.run({
                        scope: async () => {
                            await transactionContext1.current
                                .insertInto("person")
                                .values({ id: 1, name: "eridu" })
                                .execute();
                            await multiTransactionHooks.beforeAbort(
                                beforeAbort,
                            );
                            throw new Error("abort transaction");
                        },
                    }),
                ).rejects.toThrow("abort transaction");

                expect(beforeAbort).toHaveBeenCalledOnce();
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([]);
            });
        });

        describe("method: afterAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                const afterAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterAbort(afterAbort);

                expect(afterAbort).toHaveBeenCalledOnce();
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                const afterAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await multiTransactionHooks.afterAbort(afterAbort, {
                    runIfNoTransaction: false,
                });

                expect(afterAbort).not.toHaveBeenCalled();
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                const afterAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await expect(
                    transactionContext1.run({
                        scope: async () => {
                            await multiTransactionHooks.afterAbort(afterAbort);
                            throw new Error("abort transaction");
                        },
                    }),
                ).rejects.toThrow("abort transaction");

                expect(afterAbort).toHaveBeenCalledOnce();
            });
        });
    },
);
