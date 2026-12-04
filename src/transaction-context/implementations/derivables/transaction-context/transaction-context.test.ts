import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    CommitTransactionError,
    MandatoryPropagationError,
    NeverPropagationError,
    TRANSACTION_PROPAGATION,
} from "@/transaction-context/contracts/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";

import type { Database as SqliteDatabase } from "better-sqlite3";
import type { Generated } from "kysely";

import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";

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
    "class: TransactionContext",
    { tags: ["Memory", "Derivables", "Implementations", "TransactionContext"] },
    () => {
        let database: SqliteDatabase;
        let auditDatabase: SqliteDatabase;
        let kysely: Kysely<Database>;
        let auditKysely: Kysely<AuditDatabase>;
        let transactionContext: TransactionContext<Kysely<Database>>;

        beforeEach(async () => {
            database = new Sqlite(":memory:");
            auditDatabase = new Sqlite(":memory:");
            kysely = new Kysely({
                dialect: new SqliteDialect({ database }),
            });
            auditKysely = new Kysely({
                dialect: new SqliteDialect({ database: auditDatabase }),
            });

            await kysely.schema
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

            transactionContext = new TransactionContext<Kysely<Database>>({
                token: contextToken<ITransactionData<Kysely<Database>>>(
                    "transaction",
                ),
                adapter: new KyselyTransactionAdapter({ database: kysely }),
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
        });

        afterEach(() => {
            database.close();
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

        async function readPersons(): Promise<
            Array<{ id: number; name: string }>
        > {
            return await kysely
                .selectFrom("person")
                .selectAll()
                .orderBy("id")
                .execute();
        }

        async function insertPerson(id: number, name: string): Promise<void> {
            await transactionContext.current
                .insertInto("person")
                .values({ id, name })
                .execute();
        }

        describe("transaction lifecycle", () => {
            test("Should start a transaction, run the scope and commit", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                    },
                });

                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should abort the transaction when the scope throws", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readPersons()).resolves.toEqual([]);
            });
            test("Should reuse the active transaction for a nested run", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "outer");
                        await transactionContext.run({
                            scope: async () => {
                                await insertPerson(2, "inner");
                            },
                        });
                    },
                });

                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "outer" },
                    { id: 2, name: "inner" },
                ]);
            });
            test("Should run without a transaction with SUPPORTS propagation", async () => {
                let wasInTransaction = true;

                await transactionContext.run({
                    propagation: TRANSACTION_PROPAGATION.SUPPORTS,
                    scope: async () => {
                        wasInTransaction = transactionContext.isInTransaction;
                        await insertPerson(1, "eridu");
                    },
                });

                expect(wasInTransaction).toBe(false);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should throw MandatoryPropagationError with MANDATORY when no transaction is active", async () => {
                await expect(
                    transactionContext.run({
                        propagation: TRANSACTION_PROPAGATION.MANDATORY,
                        scope: async () => {},
                    }),
                ).rejects.toBeInstanceOf(MandatoryPropagationError);
            });
            test("Should throw NeverPropagationError with NEVER inside a transaction", async () => {
                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.run({
                                propagation: TRANSACTION_PROPAGATION.NEVER,
                                scope: async () => {},
                            });
                        },
                    }),
                ).rejects.toBeInstanceOf(NeverPropagationError);
            });
        });

        describe("connection state", () => {
            test("Should expose the base client outside a transaction", () => {
                expect(transactionContext.client).toBe(kysely);
                expect(transactionContext.transaction).toBeNull();
                expect(transactionContext.current).toBe(kysely);
                expect(transactionContext.isInTransaction).toBe(false);
            });
            test("Should expose the transaction client inside a transaction", async () => {
                await transactionContext.run({
                    scope: () => {
                        expect(transactionContext.client).toBe(kysely);
                        expect(transactionContext.transaction).toBe(
                            transactionContext.current,
                        );
                        expect(transactionContext.current).not.toBe(kysely);
                        expect(transactionContext.isInTransaction).toBe(true);
                        expect(transactionContext.getTransactionOrFail()).toBe(
                            transactionContext.current,
                        );
                    },
                });
            });
            test("Should throw MandatoryPropagationError from getTransactionOrFail outside a transaction", () => {
                expect(() => transactionContext.getTransactionOrFail()).toThrow(
                    MandatoryPropagationError,
                );
            });
        });

        describe("hook: beforeStart", () => {
            test("Should run before the transaction starts", async () => {
                let wasInTransaction = true;

                await transactionContext.run({
                    beforeStart: async () => {
                        wasInTransaction = transactionContext.isInTransaction;
                        await createHook("beforeStart")();
                    },
                    scope: async () => {
                        await insertPerson(1, "eridu");
                    },
                });

                expect(wasInTransaction).toBe(false);
                await expect(readEvents()).resolves.toEqual(["beforeStart"]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should run every beforeStart hook in registration order", async () => {
                await transactionContext.run({
                    beforeStart: [
                        createHook("beforeStart:1"),
                        createHook("beforeStart:2"),
                    ],
                    scope: async () => {},
                });

                await expect(readEvents()).resolves.toEqual([
                    "beforeStart:1",
                    "beforeStart:2",
                ]);
            });
            test("Should not start the transaction when a beforeStart hook throws", async () => {
                const failure = new Error("beforeStart failed");

                await expect(
                    transactionContext.run({
                        beforeStart: () => Promise.reject(failure),
                        scope: async () => {
                            await insertPerson(1, "eridu");
                        },
                    }),
                ).rejects.toBe(failure);

                expect(transactionContext.isInTransaction).toBe(false);
                await expect(readPersons()).resolves.toEqual([]);
            });
        });

        describe("hook: afterStart", () => {
            test("Should run after the transaction starts", async () => {
                let wasInTransaction = false;

                await transactionContext.run({
                    afterStart: async () => {
                        wasInTransaction = transactionContext.isInTransaction;
                        await insertPerson(1, "afterStart");
                    },
                    scope: async () => {},
                });

                expect(wasInTransaction).toBe(true);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "afterStart" },
                ]);
            });
            test("Should run every afterStart hook in registration order", async () => {
                await transactionContext.run({
                    afterStart: [
                        createHook("afterStart:1"),
                        createHook("afterStart:2"),
                    ],
                    scope: async () => {},
                });

                await expect(readEvents()).resolves.toEqual([
                    "afterStart:1",
                    "afterStart:2",
                ]);
            });
            test("Should not run the scope when an afterStart hook throws", async () => {
                const failure = new Error("afterStart failed");
                let scopeRan = false;

                await expect(
                    transactionContext.run({
                        afterStart: () => Promise.reject(failure),
                        scope: async () => {
                            scopeRan = true;
                            await insertPerson(1, "eridu");
                        },
                    }),
                ).rejects.toBe(failure);

                expect(scopeRan).toBe(false);
                await expect(readPersons()).resolves.toEqual([]);
            });
        });

        describe("hook: beforeCommit", () => {
            test("Should run while the transaction is active before commit", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                        await transactionContext.beforeCommit(async () => {
                            expect(transactionContext.isInTransaction).toBe(
                                true,
                            );
                            await expect(
                                transactionContext.current
                                    .selectFrom("person")
                                    .selectAll()
                                    .execute(),
                            ).resolves.toEqual([{ id: 1, name: "eridu" }]);
                            await createHook("beforeCommit")();
                        });
                    },
                });

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should run every beforeCommit hook in registration order", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await transactionContext.beforeCommit(
                            createHook("beforeCommit:1"),
                        );
                        await transactionContext.beforeCommit(
                            createHook("beforeCommit:2"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual([
                    "beforeCommit:1",
                    "beforeCommit:2",
                ]);
            });
            test("Should surface a beforeCommit hook failure as CommitTransactionError", async () => {
                const failure = new Error("beforeCommit failed");

                const error = await transactionContext
                    .run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            await transactionContext.beforeCommit(() =>
                                Promise.reject(failure),
                            );
                        },
                    })
                    .catch((reason: unknown) => reason);

                expect(error).toBeInstanceOf(CommitTransactionError);
                expect((error as Error).cause).toBe(failure);
            });
        });

        describe("hook: afterCommit", () => {
            test("Should run after the transaction commits", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                        await transactionContext.afterCommit(async () => {
                            await expect(readPersons()).resolves.toEqual([
                                { id: 1, name: "eridu" },
                            ]);
                            await createHook("afterCommit")();
                        });
                    },
                });

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
            });
            test("Should run every afterCommit hook in registration order", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await transactionContext.afterCommit(
                            createHook("afterCommit:1"),
                        );
                        await transactionContext.afterCommit(
                            createHook("afterCommit:2"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual([
                    "afterCommit:1",
                    "afterCommit:2",
                ]);
            });
            test("Should not run afterCommit hooks when the scope throws", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.afterCommit(
                                createHook("afterCommit"),
                            );
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual([]);
            });
        });

        describe("hook: beforeAbort", () => {
            test("Should run while the transaction is active before abort", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            await transactionContext.beforeAbort(async () => {
                                expect(transactionContext.isInTransaction).toBe(
                                    true,
                                );
                                await expect(
                                    transactionContext.current
                                        .selectFrom("person")
                                        .selectAll()
                                        .execute(),
                                ).resolves.toEqual([{ id: 1, name: "eridu" }]);
                                await createHook("beforeAbort")();
                            });
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual(["beforeAbort"]);
                await expect(readPersons()).resolves.toEqual([]);
            });
            test("Should run every beforeAbort hook in registration order", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.beforeAbort(
                                createHook("beforeAbort:1"),
                            );
                            await transactionContext.beforeAbort(
                                createHook("beforeAbort:2"),
                            );
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual([
                    "beforeAbort:1",
                    "beforeAbort:2",
                ]);
            });
        });

        describe("hook: afterAbort", () => {
            test("Should run after the transaction aborts", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            await transactionContext.afterAbort(async () => {
                                await expect(readPersons()).resolves.toEqual(
                                    [],
                                );
                                await createHook("afterAbort")();
                            });
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
            test("Should run every afterAbort hook in registration order", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.afterAbort(
                                createHook("afterAbort:1"),
                            );
                            await transactionContext.afterAbort(
                                createHook("afterAbort:2"),
                            );
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual([
                    "afterAbort:1",
                    "afterAbort:2",
                ]);
            });
            test("Should not run afterAbort hooks when the transaction commits", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await transactionContext.afterAbort(
                            createHook("afterAbort"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual([]);
            });
        });

        describe("hook ordering", () => {
            test("Should run start and commit hooks in phase order", async () => {
                await transactionContext.run({
                    beforeStart: createHook("beforeStart"),
                    afterStart: createHook("afterStart"),
                    scope: async () => {
                        await transactionContext.beforeCommit(
                            createHook("beforeCommit"),
                        );
                        await transactionContext.afterCommit(
                            createHook("afterCommit"),
                        );
                    },
                });

                await expect(readEvents()).resolves.toEqual([
                    "beforeStart",
                    "afterStart",
                    "beforeCommit",
                    "afterCommit",
                ]);
            });
            test("Should run abort hooks in phase order", async () => {
                const failure = new Error("scope failed");

                await expect(
                    transactionContext.run({
                        beforeStart: createHook("beforeStart"),
                        afterStart: createHook("afterStart"),
                        scope: async () => {
                            await transactionContext.beforeAbort(
                                createHook("beforeAbort"),
                            );
                            await transactionContext.afterAbort(
                                createHook("afterAbort"),
                            );
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                await expect(readEvents()).resolves.toEqual([
                    "beforeStart",
                    "afterStart",
                    "beforeAbort",
                    "afterAbort",
                ]);
            });
        });

        describe("hooks without an active transaction", () => {
            test("Should run beforeStart hooks immediately for a SUPPORTS run", async () => {
                await transactionContext.run({
                    propagation: TRANSACTION_PROPAGATION.SUPPORTS,
                    beforeStart: createHook("beforeStart"),
                    scope: async () => {},
                });

                await expect(readEvents()).resolves.toEqual(["beforeStart"]);
            });
            test("Should run afterStart hooks immediately for a SUPPORTS run", async () => {
                await transactionContext.run({
                    propagation: TRANSACTION_PROPAGATION.SUPPORTS,
                    afterStart: createHook("afterStart"),
                    scope: async () => {},
                });

                await expect(readEvents()).resolves.toEqual(["afterStart"]);
            });
            test("Should run beforeCommit hooks immediately when no transaction is active", async () => {
                await transactionContext.beforeCommit(
                    createHook("beforeCommit"),
                );

                await expect(readEvents()).resolves.toEqual(["beforeCommit"]);
            });
            test("Should run afterCommit hooks immediately when no transaction is active", async () => {
                await transactionContext.afterCommit(createHook("afterCommit"));

                await expect(readEvents()).resolves.toEqual(["afterCommit"]);
            });
            test("Should run beforeAbort hooks immediately when no transaction is active", async () => {
                await transactionContext.beforeAbort(createHook("beforeAbort"));

                await expect(readEvents()).resolves.toEqual(["beforeAbort"]);
            });
            test("Should run afterAbort hooks immediately when no transaction is active", async () => {
                await transactionContext.afterAbort(createHook("afterAbort"));

                await expect(readEvents()).resolves.toEqual(["afterAbort"]);
            });
            test("Should not run the hook when runIfNoTransaction is false", async () => {
                await transactionContext.afterCommit(
                    createHook("afterCommit"),
                    {
                        runIfNoTransaction: false,
                    },
                );

                await expect(readEvents()).resolves.toEqual([]);
            });
        });
    },
);
