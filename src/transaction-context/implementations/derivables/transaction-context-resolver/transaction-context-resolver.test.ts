import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";
import { TransactionContextResolver } from "@/transaction-context/implementations/derivables/transaction-context-resolver/transaction-context-resolver.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type { Database as SqliteDatabase } from "better-sqlite3";
import type { Generated } from "kysely";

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
    "class: TransactionContextResolver",
    { tags: ["Memory", "Derivables", "Implementations", "TransactionContext"] },
    () => {
        type Adapters = "adapter1" | "adapter2" | "adapter3";
        type RegisteredAdapters = Exclude<Adapters, "adapter3">;

        let database1: SqliteDatabase;
        let database2: SqliteDatabase;
        let auditDatabase: SqliteDatabase;
        let kysely1: Kysely<Database>;
        let kysely2: Kysely<Database>;
        let auditKysely: Kysely<AuditDatabase>;
        let resolver: TransactionContextResolver<Adapters>;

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

            resolver = new TransactionContextResolver<Adapters>({
                adapters: {
                    adapter1: new KyselyTransactionAdapter({
                        database: kysely1,
                    }),
                    adapter2: new KyselyTransactionAdapter({
                        database: kysely2,
                    }),
                },
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
                defaultAdapter: "adapter1",
            });
            resolver.init();
        });

        afterEach(() => {
            database1.close();
            database2.close();
            auditDatabase.close();
        });

        function useContext(
            adapterName: RegisteredAdapters,
        ): TransactionContext<Kysely<Database>> {
            return resolver.use(adapterName) as TransactionContext<
                Kysely<Database>
            >;
        }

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

        describe("Method: use", () => {
            test("Should throw DefaultAdapterNotDefinedError when called without arguments and no default adapter is configured", () => {
                const resolverWithoutDefaultAdapter =
                    new TransactionContextResolver<Adapters>({
                        adapters: {
                            adapter1: new KyselyTransactionAdapter({
                                database: kysely1,
                            }),
                            adapter2: new KyselyTransactionAdapter({
                                database: kysely2,
                            }),
                        },
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    });

                expect(() => {
                    resolverWithoutDefaultAdapter.use();
                }).toThrow(DefaultAdapterNotDefinedError);
            });

            test("Should throw UnregisteredAdapterError when called with an adapter name that is not registered", () => {
                expect(() => {
                    resolver.use("adapter3");
                }).toThrow(UnregisteredAdapterError);
            });

            test("Should return the transaction context of the registered adapter when called with its name", () => {
                expect(resolver.use("adapter1")).toBeInstanceOf(
                    TransactionContext,
                );
                expect(resolver.use("adapter2")).not.toBe(
                    resolver.use("adapter1"),
                );
            });

            test("Should use the default adapter when called without arguments", async () => {
                const context = resolver.use() as TransactionContext<
                    Kysely<Database>
                >;
                await context.run({
                    scope: async () => {
                        await context.current
                            .insertInto("person")
                            .values({ id: 1, name: "eridu" })
                            .execute();
                    },
                });

                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
                await expect(
                    kysely2.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([]);
            });

            test("Should use the explicitly selected adapter when called with its name", async () => {
                const context = useContext("adapter2");
                await context.run({
                    scope: async () => {
                        await context.current
                            .insertInto("person")
                            .values({ id: 1, name: "eridu" })
                            .execute();
                    },
                });

                await expect(
                    kysely2.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([]);
            });
        });

        describe("Method: beforeStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.beforeStart(createHook("beforeStart"));

                await expect(readEvents()).resolves.toEqual(["beforeStart"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.beforeStart(createHook("beforeStart"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                await useContext("adapter1").run({
                    scope: async () => {
                        await resolver.beforeStart(createHook("beforeStart"));

                        await expect(readEvents()).resolves.toEqual([]);
                    },
                });
            });
        });

        describe("Method: afterStart", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.afterStart(createHook("afterStart"));

                await expect(readEvents()).resolves.toEqual(["afterStart"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.afterStart(createHook("afterStart"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should not call the hook immediately when a transaction is active", async () => {
                await useContext("adapter1").run({
                    scope: async () => {
                        await resolver.afterStart(createHook("afterStart"));

                        await expect(readEvents()).resolves.toEqual([]);
                    },
                });
            });
        });

        describe("Method: beforeCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.beforeCommit(createHook("beforeCommit"));

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.beforeCommit(createHook("beforeCommit"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction commits", async () => {
                await useContext("adapter1").run({
                    scope: async () => {
                        await resolver.beforeCommit(createHook("beforeCommit"));
                    },
                });

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
            });
        });

        describe("Method: afterCommit", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.afterCommit(createHook("afterCommit"));

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.afterCommit(createHook("afterCommit"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once after the active transaction commits", async () => {
                const context1 = useContext("adapter1");
                await context1.run({
                    scope: async () => {
                        await context1.current
                            .insertInto("person")
                            .values({ id: 1, name: "eridu" })
                            .execute();
                        await resolver.afterCommit(createHook("afterCommit"));
                    },
                });

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
                await expect(
                    kysely1.selectFrom("person").selectAll().execute(),
                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
            });
            test("Should call the hook once per active transaction", async () => {
                const context1 = useContext("adapter1");
                const context2 = useContext("adapter2");
                await context1.run({
                    scope: async () => {
                        await context2.run({
                            scope: async () => {
                                await resolver.afterCommit(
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

        describe("Method: beforeAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.beforeAbort(createHook("beforeAbort"));

                await expect(readEvents()).resolves.toEqual(["beforeAbort"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.beforeAbort(createHook("beforeAbort"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                const context1 = useContext("adapter1");
                await expect(
                    context1.run({
                        scope: async () => {
                            await context1.current
                                .insertInto("person")
                                .values({ id: 1, name: "eridu" })
                                .execute();
                            await resolver.beforeAbort(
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

        describe("Method: afterAbort", () => {
            test("Should call the hook immediately when no transaction is active", async () => {
                await resolver.afterAbort(createHook("afterAbort"));

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
            test("Should not call the hook when runIfNoTransaction is false and no transaction is active", async () => {
                await resolver.afterAbort(createHook("afterAbort"), {
                    runIfNoTransaction: false,
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
            test("Should call the hook once when the active transaction aborts", async () => {
                const context1 = useContext("adapter1");
                await expect(
                    context1.run({
                        scope: async () => {
                            await resolver.afterAbort(createHook("afterAbort"));
                            throw new Error("abort transaction");
                        },
                    }),
                ).rejects.toThrow("abort transaction");

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
        });
    },
);
