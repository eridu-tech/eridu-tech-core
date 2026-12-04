import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";
import { MultiTransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context-resolver/multi-transaction-hooks.js";

import type { Database as SqliteDatabase } from "better-sqlite3";
import type { Generated } from "kysely";

import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";

type Database = {
    person: {
        id: number;
        name: string;
    };
};

type AuditDatabase = {
    event: {
        id: Generated<number>;
        name: string;
    };
};

describe(
    "class: MultiTransactionHooks",
    { tags: ["Memory", "Derivables", "Implementations", "TransactionContext"] },
    () => {
        let database1: SqliteDatabase;
        let database2: SqliteDatabase;
        let auditDatabase: SqliteDatabase;
        let kysely1: Kysely<Database>;
        let kysely2: Kysely<Database>;
        let auditKysely: Kysely<AuditDatabase>;
        let transactionContext1: TransactionContext<Kysely<Database>>;
        let transactionContext2: TransactionContext<Kysely<Database>>;
        let multiTransactionHooks: MultiTransactionHooks;

        beforeEach(async () => {
            database1 = new Sqlite(":memory:");
            database2 = new Sqlite(":memory:");
            auditDatabase = new Sqlite(":memory:");
            kysely1 = new Kysely({
                dialect: new SqliteDialect({ database: database1 }),
            });
            kysely2 = new Kysely({
                dialect: new SqliteDialect({ database: database2 }),
            });
            auditKysely = new Kysely({
                dialect: new SqliteDialect({ database: auditDatabase }),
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
            await auditKysely.schema
                .createTable("event")
                .addColumn("id", "integer", (column) =>
                    column.primaryKey().autoIncrement(),
                )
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
            auditDatabase.close();
        });

        function createHook(name: string): () => Promise<void> {
            return async () => {
                await auditKysely
                    .insertInto("event")
                    .values({ name })
                    .execute();
            };
        }

        async function readEvents(): Promise<Array<string>> {
            const rows = await auditKysely
                .selectFrom("event")
                .select("name")
                .orderBy("id")
                .execute();
            return rows.map((row) => row.name);
        }

        describe("method: beforeStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.beforeStart(
                    createHook("beforeStart"),
                );

                await expect(readEvents()).resolves.toEqual(["beforeStart"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.beforeStart(
                    createHook("beforeStart"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.beforeStart(
                            createHook("beforeStart"),
                        );

                        await expect(readEvents()).resolves.toEqual([]);
                    },
                });
            });
        });

        describe("method: afterStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.afterStart(
                    createHook("afterStart"),
                );

                await expect(readEvents()).resolves.toEqual(["afterStart"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.afterStart(
                    createHook("afterStart"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.afterStart(
                            createHook("afterStart"),
                        );

                        await expect(readEvents()).resolves.toEqual([]);
                    },
                });
            });
        });

        describe("method: beforeCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.beforeCommit(
                    createHook("beforeCommit"),
                );

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.beforeCommit(
                    createHook("beforeCommit"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction commits", async () => {
                await transactionContext1.run({
                    scope: async () => {
                        await multiTransactionHooks.beforeCommit(
                            createHook("beforeCommit"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
            });
        });

        describe("method: afterCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.afterCommit(
                    createHook("afterCommit"),
                );

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.afterCommit(
                    createHook("afterCommit"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once after the active transaction commits", async () => {
                await transactionContext1.run({
                    scope: async () => {
                        await transactionContext1.current
                            .insertInto("person")
                            .values({ id: 1, name: "eridu" })
                            .execute();
                        await multiTransactionHooks.afterCommit(
                            createHook("afterCommit"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
            });
            test("Should call the hook once per active transaction", async () => {
                await transactionContext1.run({
                    scope: async () => {
                        await transactionContext2.run({
                            scope: async () => {
                                await multiTransactionHooks.afterCommit(
                                    createHook("afterCommit"),
                                );
                            },
                        });
                    },
                });

                await expect(readEvents()).resolves.toEqual([
                    "afterCommit",
                    "afterCommit",
                ]);
            });
        });

        describe("method: beforeAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.beforeAbort(
                    createHook("beforeAbort"),
                );

                await expect(readEvents()).resolves.toEqual(["beforeAbort"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.beforeAbort(
                    createHook("beforeAbort"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                await expect(
                    transactionContext1.run({
                        scope: async () => {
                            await transactionContext1.current
                                .insertInto("person")
                                .values({ id: 1, name: "eridu" })
                                .execute();
                            await multiTransactionHooks.beforeAbort(
                                createHook("beforeAbort"),
                            );
                            throw new Error("abort transaction");
                        },
                    }),
                ).rejects.toThrow("abort transaction");

                await expect(readEvents()).resolves.toEqual(["beforeAbort"]);
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([]);
            });
        });

        describe("method: afterAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await multiTransactionHooks.afterAbort(
                    createHook("afterAbort"),
                );

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await multiTransactionHooks.afterAbort(
                    createHook("afterAbort"),
                    { runIfNoTransaction: false },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                await expect(
                    transactionContext1.run({
                        scope: async () => {
                            await multiTransactionHooks.afterAbort(
                                createHook("afterAbort"),
                            );
                            throw new Error("abort transaction");
                        },
                    }),
                ).rejects.toThrow("abort transaction");

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
        });
    },
);
