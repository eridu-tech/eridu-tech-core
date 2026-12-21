import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { collectAsync } from "@/test-utilities/functions/_module.js";
import {
    CommitTransactionError,
    MandatoryPropagationError,
    NeverPropagationError,
    TRANSACTION_PROPAGATION,
} from "@/transaction-context/contracts/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";

import type { Database as SqliteDatabase } from "better-sqlite3";

import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";

type Database = {
    person: {
        id: number;
        name: string;
    };
};

describe(
    "class: TransactionContext",
    { tags: ["Memory", "Derivables", "Implementations", "TransactionContext"] },
    () => {
        let database: SqliteDatabase;
        let kysely: Kysely<Database>;
        let transactionContext: TransactionContext<Kysely<Database>>;

        beforeEach(async () => {
            database = new Sqlite(":memory:");
            kysely = new Kysely({
                dialect: new SqliteDialect({ database }),
            });

            await kysely.schema
                .createTable("person")
                .addColumn("id", "integer", (column) => column.primaryKey())
                .addColumn("name", "varchar(255)", (column) => column.notNull())
                .execute();

            transactionContext = new TransactionContext<Kysely<Database>>({
                token: contextToken<ITransactionData<Kysely<Database>>>(
                    "transaction",
                ),
                adapter: new KyselyTransactionAdapter({ database: kysely }),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
        });

        afterEach(() => {
            database.close();
        });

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
            test("Should return the value returned by the scope", async () => {
                const result = await transactionContext.run({
                    scope: () => Promise.resolve("scope-result"),
                });

                expect(result).toBe("scope-result");
            });
            test("Should leave the context without a transaction after the scope completes", async () => {
                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                    },
                });

                expect(transactionContext.isInTransaction).toBe(false);
                expect(transactionContext.transaction).toBeNull();
                expect(transactionContext.current).toBe(kysely);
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
                const wasInTransaction: Array<boolean> = [];
                const scope = vi.fn(async (): Promise<void> => {
                    wasInTransaction.push(transactionContext.isInTransaction);
                    await insertPerson(1, "eridu");
                });

                await transactionContext.run({
                    propagation: TRANSACTION_PROPAGATION.SUPPORTS,
                    scope,
                });

                expect(scope).toHaveBeenCalledOnce();
                expect(wasInTransaction).toEqual([false]);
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
                const observations: Array<{
                    client: unknown;
                    transaction: unknown;
                    current: unknown;
                    isInTransaction: boolean;
                    transactionOrFail: unknown;
                }> = [];

                await transactionContext.run({
                    scope: () => {
                        observations.push({
                            client: transactionContext.client,
                            transaction: transactionContext.transaction,
                            current: transactionContext.current,
                            isInTransaction: transactionContext.isInTransaction,
                            transactionOrFail:
                                transactionContext.getTransactionOrFail(),
                        });
                    },
                });

                expect(observations).toHaveLength(1);
                const [observed] = observations;
                expect(observed?.client).toBe(kysely);
                expect(observed?.transaction).toBe(observed?.current);
                expect(observed?.current).not.toBe(kysely);
                expect(observed?.isInTransaction).toBe(true);
                expect(observed?.transactionOrFail).toBe(observed?.current);
            });
            test("Should throw MandatoryPropagationError from getTransactionOrFail outside a transaction", () => {
                expect(() => transactionContext.getTransactionOrFail()).toThrow(
                    MandatoryPropagationError,
                );
            });
        });

        describe("hook: beforeStart", () => {
            test("Should run beforeStart hooks before the transaction starts", async () => {
                const wasInTransaction: Array<boolean> = [];
                const beforeStart = vi.fn((): void => {
                    wasInTransaction.push(transactionContext.isInTransaction);
                });

                await transactionContext.run({
                    beforeStart,
                    scope: async () => {
                        await insertPerson(1, "eridu");
                    },
                });

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(wasInTransaction).toEqual([false]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should run every beforeStart hook in registration order", async () => {
                const firstBeforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    beforeStart: [firstBeforeStart, secondBeforeStart],
                    scope: async () => {},
                });

                expect(firstBeforeStart).toHaveBeenCalledOnce();
                expect(secondBeforeStart).toHaveBeenCalledOnce();
                expect(
                    firstBeforeStart.mock.invocationCallOrder[0],
                ).toBeLessThan(
                    secondBeforeStart.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not start the transaction when a beforeStart hook throws", async () => {
                const failure = new Error("beforeStart failed");
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.reject(failure),
                );
                const scope = vi.fn(async (): Promise<void> => {
                    await insertPerson(1, "eridu");
                });

                await expect(
                    transactionContext.run({
                        beforeStart,
                        scope,
                    }),
                ).rejects.toBe(failure);

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(scope).not.toHaveBeenCalled();
                expect(transactionContext.isInTransaction).toBe(false);
                await expect(readPersons()).resolves.toEqual([]);
            });
            test("Should run beforeStart hooks outside the active transaction", async () => {
                const failure = new Error("scope failed");
                const beforeStart = vi.fn(async (): Promise<void> => {
                    await insertPerson(1, "beforeStart");
                });

                await expect(
                    transactionContext.run({
                        beforeStart,
                        scope: async () => {
                            await insertPerson(2, "scope");
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                expect(beforeStart).toHaveBeenCalledOnce();
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "beforeStart" },
                ]);
            });
            test("Should not run a beforeStart hook when runIfNoTransaction is false", async () => {
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    beforeStart: {
                        hook: beforeStart,
                        runIfNoTransaction: false,
                    },
                    scope: async () => {},
                });

                expect(beforeStart).not.toHaveBeenCalled();
            });
            test("Should not run beforeStart hooks again for a nested run", async () => {
                const wasInTransaction: Array<boolean> = [];
                const beforeStart = vi.fn((): void => {
                    wasInTransaction.push(transactionContext.isInTransaction);
                });

                await transactionContext.run({
                    beforeStart,
                    scope: async () => {
                        await transactionContext.run({
                            beforeStart,
                            scope: () => Promise.resolve(),
                        });
                    },
                });

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(wasInTransaction).toEqual([false]);
            });
        });

        describe("hook: afterStart", () => {
            test("Should run afterStart hooks after beforeStart hooks and before the scope", async () => {
                const beforeStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const scope = vi.fn((): Promise<void> => Promise.resolve());

                await transactionContext.run({
                    beforeStart,
                    afterStart,
                    scope,
                });

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(afterStart).toHaveBeenCalledOnce();
                expect(scope).toHaveBeenCalledOnce();
                expect(beforeStart.mock.invocationCallOrder[0]).toBeLessThan(
                    afterStart.mock.invocationCallOrder[0] as number,
                );
                expect(afterStart.mock.invocationCallOrder[0]).toBeLessThan(
                    scope.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run every afterStart hook in registration order", async () => {
                const firstAfterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondAfterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    afterStart: [firstAfterStart, secondAfterStart],
                    scope: async () => {},
                });

                expect(firstAfterStart).toHaveBeenCalledOnce();
                expect(secondAfterStart).toHaveBeenCalledOnce();
                expect(
                    firstAfterStart.mock.invocationCallOrder[0],
                ).toBeLessThan(
                    secondAfterStart.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run the scope when an afterStart hook throws", async () => {
                const failure = new Error("afterStart failed");
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.reject(failure),
                );
                const scope = vi.fn(async (): Promise<void> => {
                    await insertPerson(1, "eridu");
                });

                await expect(
                    transactionContext.run({
                        afterStart,
                        scope,
                    }),
                ).rejects.toBe(failure);

                expect(afterStart).toHaveBeenCalledOnce();
                expect(scope).not.toHaveBeenCalled();
                await expect(readPersons()).resolves.toEqual([]);
            });
            test("Should run afterStart hooks outside the transaction", async () => {
                const failure = new Error("scope failed");
                const wasInTransaction: Array<boolean> = [];
                const afterStart = vi.fn(async (): Promise<void> => {
                    wasInTransaction.push(transactionContext.isInTransaction);
                    await insertPerson(1, "afterStart");
                });

                await expect(
                    transactionContext.run({
                        afterStart,
                        scope: async () => {
                            await insertPerson(2, "scope");
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                expect(afterStart).toHaveBeenCalledOnce();
                expect(wasInTransaction).toEqual([false]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "afterStart" },
                ]);
            });
            test("Should run afterStart hooks before beforeCommit hooks", async () => {
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    afterStart,
                    scope: async () => {
                        await transactionContext.beforeCommit(beforeCommit);
                    },
                });

                expect(afterStart).toHaveBeenCalledOnce();
                expect(beforeCommit).toHaveBeenCalledOnce();
                expect(afterStart.mock.invocationCallOrder[0]).toBeLessThan(
                    beforeCommit.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run an afterStart hook when runIfNoTransaction is false", async () => {
                const afterStart = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    afterStart: {
                        hook: afterStart,
                        runIfNoTransaction: false,
                    },
                    scope: async () => {},
                });

                expect(afterStart).not.toHaveBeenCalled();
            });
            test("Should not run afterStart hooks again for a nested run", async () => {
                const wasInTransaction: Array<boolean> = [];
                const afterStart = vi.fn((): void => {
                    wasInTransaction.push(transactionContext.isInTransaction);
                });

                await transactionContext.run({
                    afterStart,
                    scope: async () => {
                        await transactionContext.run({
                            afterStart,
                            scope: () => Promise.resolve(),
                        });
                    },
                });

                expect(afterStart).toHaveBeenCalledOnce();
                expect(wasInTransaction).toEqual([false]);
            });
        });

        describe("hook: beforeCommit", () => {
            test("Should run while the transaction is active before commit", async () => {
                const observations: Array<{
                    isInTransaction: boolean;
                    persons: Array<{ id: number; name: string }>;
                }> = [];
                const beforeCommit = vi.fn(async (): Promise<void> => {
                    observations.push({
                        isInTransaction: transactionContext.isInTransaction,
                        persons: await transactionContext.current
                            .selectFrom("person")
                            .selectAll()
                            .execute(),
                    });
                });

                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                        await transactionContext.beforeCommit(beforeCommit);
                    },
                });

                expect(beforeCommit).toHaveBeenCalledOnce();
                expect(observations).toEqual([
                    {
                        isInTransaction: true,
                        persons: [{ id: 1, name: "eridu" }],
                    },
                ]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should run every beforeCommit hook in registration order", async () => {
                const firstBeforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    scope: async () => {
                        await transactionContext.beforeCommit(
                            firstBeforeCommit,
                        );
                        await transactionContext.beforeCommit(
                            secondBeforeCommit,
                        );
                    },
                });

                expect(firstBeforeCommit).toHaveBeenCalledOnce();
                expect(secondBeforeCommit).toHaveBeenCalledOnce();
                expect(
                    firstBeforeCommit.mock.invocationCallOrder[0],
                ).toBeLessThan(
                    secondBeforeCommit.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should surface a beforeCommit hook failure as CommitTransactionError", async () => {
                const failure = new Error("beforeCommit failed");
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.reject(failure),
                );

                const error = await transactionContext
                    .run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            await transactionContext.beforeCommit(beforeCommit);
                        },
                    })
                    .catch((reason: unknown) => reason);

                expect(beforeCommit).toHaveBeenCalledOnce();
                expect(error).toBeInstanceOf(CommitTransactionError);
                expect((error as Error).cause).toBe(failure);
            });
        });

        describe("hook: afterCommit", () => {
            test("Should run after the transaction commits", async () => {
                const personsAfterCommit: Array<
                    Array<{ id: number; name: string }>
                > = [];
                const afterCommit = vi.fn(async (): Promise<void> => {
                    personsAfterCommit.push(await readPersons());
                });

                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "eridu");
                        await transactionContext.afterCommit(afterCommit);
                    },
                });

                expect(afterCommit).toHaveBeenCalledOnce();
                expect(personsAfterCommit).toEqual([
                    [{ id: 1, name: "eridu" }],
                ]);
            });
            test("Should run every afterCommit hook in registration order", async () => {
                const firstAfterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondAfterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.run({
                    scope: async () => {
                        await transactionContext.afterCommit(firstAfterCommit);
                        await transactionContext.afterCommit(secondAfterCommit);
                    },
                });

                expect(firstAfterCommit).toHaveBeenCalledOnce();
                expect(secondAfterCommit).toHaveBeenCalledOnce();
                expect(
                    firstAfterCommit.mock.invocationCallOrder[0],
                ).toBeLessThan(
                    secondAfterCommit.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run afterCommit hooks when the scope throws", async () => {
                const failure = new Error("scope failed");
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.afterCommit(afterCommit);
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                expect(afterCommit).not.toHaveBeenCalled();
            });
        });

        describe("hook: beforeAbort", () => {
            test("Should run while the transaction is active before abort", async () => {
                const failure = new Error("scope failed");
                const observations: Array<{
                    isInTransaction: boolean;
                    persons: Array<{ id: number; name: string }>;
                }> = [];
                const beforeAbort = vi.fn(async (): Promise<void> => {
                    observations.push({
                        isInTransaction: transactionContext.isInTransaction,
                        persons: await transactionContext.current
                            .selectFrom("person")
                            .selectAll()
                            .execute(),
                    });
                });

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await insertPerson(1, "eridu");
                            await transactionContext.beforeAbort(beforeAbort);
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                expect(beforeAbort).toHaveBeenCalledOnce();
                expect(observations).toEqual([
                    {
                        isInTransaction: true,
                        persons: [{ id: 1, name: "eridu" }],
                    },
                ]);
                await expect(readPersons()).resolves.toEqual([]);
            });
            test("Should run every beforeAbort hook in registration order", async () => {
                const failure = new Error("scope failed");
                const firstBeforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await expect(
                    transactionContext.run({
                        scope: async () => {
                            await transactionContext.beforeAbort(
                                firstBeforeAbort,
                            );
                            await transactionContext.beforeAbort(
                                secondBeforeAbort,
                            );
                            throw failure;
                        },
                    }),
                ).rejects.toBe(failure);

                expect(firstBeforeAbort).toHaveBeenCalledOnce();
                expect(secondBeforeAbort).toHaveBeenCalledOnce();
                expect(
                    firstBeforeAbort.mock.invocationCallOrder[0],
                ).toBeLessThan(
                    secondBeforeAbort.mock.invocationCallOrder[0] as number,
                );
            });
        });

        describe("hooks without an active transaction", () => {
            test("Should run beforeCommit hooks immediately when no transaction is active", async () => {
                const beforeCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.beforeCommit(beforeCommit);

                expect(beforeCommit).toHaveBeenCalledOnce();
            });
            test("Should run afterCommit hooks immediately when no transaction is active", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.afterCommit(afterCommit);

                expect(afterCommit).toHaveBeenCalledOnce();
            });
            test("Should run beforeAbort hooks immediately when no transaction is active", async () => {
                const beforeAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.beforeAbort(beforeAbort);

                expect(beforeAbort).toHaveBeenCalledOnce();
            });
            test("Should run afterAbort hooks immediately when no transaction is active", async () => {
                const afterAbort = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.afterAbort(afterAbort);

                expect(afterAbort).toHaveBeenCalledOnce();
            });
            test("Should not run the hook when runIfNoTransaction is false", async () => {
                const afterCommit = vi.fn((): Promise<void> =>
                    Promise.resolve(),
                );

                await transactionContext.afterCommit(afterCommit, {
                    runIfNoTransaction: false,
                });

                expect(afterCommit).not.toHaveBeenCalled();
            });
        });

        describe("runStream: transaction lifecycle", () => {
            test("Should pass every iterable value through in order", async () => {
                const values = await collectAsync(
                    transactionContext.runStream({
                        iterable: (async function* () {
                            await Promise.resolve();
                            yield 1;
                            yield 2;
                        })(),
                    }),
                );

                expect(values).toEqual([1, 2]);
                expect(transactionContext.isInTransaction).toBe(false);
            });
            test("Should propagate the iterable error to the stream consumer", async () => {
                const failure = new Error("iterable failed");

                const error = await collectAsync(
                    transactionContext.runStream({
                        iterable: (async function* () {
                            await Promise.resolve();
                            yield 1;
                            throw failure;
                        })(),
                    }),
                ).catch((reason: unknown) => reason);

                expect(error).toBe(failure);
            });
            test("Should stop producing values when the stream is closed early", async () => {
                const produced: Array<number> = [];

                for await (const _value of transactionContext.runStream({
                    iterable: (async function* () {
                        await Promise.resolve();
                        produced.push(1);
                        yield 1;
                        produced.push(2);
                        yield 2;
                    })(),
                })) {
                    break;
                }

                expect(produced).toEqual([1]);
            });
            test("Should reuse the active transaction for a nested runStream", async () => {
                const values: Array<Array<number>> = [];

                await transactionContext.run({
                    scope: async () => {
                        await insertPerson(1, "outer");
                        values.push(
                            await collectAsync(
                                transactionContext.runStream({
                                    iterable: (async function* () {
                                        await insertPerson(2, "inner");
                                        yield 1;
                                    })(),
                                }),
                            ),
                        );
                    },
                });

                expect(values).toEqual([[1]]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "outer" },
                    { id: 2, name: "inner" },
                ]);
            });
            test("Should run without a transaction with SUPPORTS propagation", async () => {
                const wasInTransaction: Array<boolean> = [];

                const values = await collectAsync(
                    transactionContext.runStream({
                        propagation: TRANSACTION_PROPAGATION.SUPPORTS,
                        iterable: (async function* () {
                            wasInTransaction.push(
                                transactionContext.isInTransaction,
                            );
                            await insertPerson(1, "eridu");
                            yield 1;
                        })(),
                    }),
                );

                expect(values).toEqual([1]);
                expect(wasInTransaction).toEqual([false]);
                await expect(readPersons()).resolves.toEqual([
                    { id: 1, name: "eridu" },
                ]);
            });
            test("Should throw MandatoryPropagationError with MANDATORY when no transaction is active", async () => {
                const error = await collectAsync(
                    transactionContext.runStream({
                        propagation: TRANSACTION_PROPAGATION.MANDATORY,
                        iterable: (async function* () {
                            await Promise.resolve();
                            yield 1;
                        })(),
                    }),
                ).catch((reason: unknown) => reason);

                expect(error).toBeInstanceOf(MandatoryPropagationError);
            });
            test("Should throw NeverPropagationError with NEVER inside a transaction", async () => {
                const errors: Array<unknown> = [];

                await transactionContext.run({
                    scope: async () => {
                        errors.push(
                            await collectAsync(
                                transactionContext.runStream({
                                    propagation: TRANSACTION_PROPAGATION.NEVER,
                                    iterable: (async function* () {
                                        await Promise.resolve();
                                        yield 1;
                                    })(),
                                }),
                            ).catch((reason: unknown) => reason),
                        );
                    },
                });

                expect(errors).toHaveLength(1);
                expect(errors[0]).toBeInstanceOf(NeverPropagationError);
            });
            test("Should not start the transaction until the stream is consumed", async () => {
                const stream = transactionContext.runStream({
                    iterable: (async function* () {
                        await Promise.resolve();
                        yield 1;
                    })(),
                });

                expect(transactionContext.isInTransaction).toBe(false);

                await collectAsync(stream);

                expect(transactionContext.isInTransaction).toBe(false);
            });
        });

        describe("runStream: connection state", () => {
            test("Should leave the context without a transaction after the stream completes", async () => {
                await collectAsync(
                    transactionContext.runStream({
                        iterable: (async function* () {
                            await Promise.resolve();
                            yield 1;
                        })(),
                    }),
                );

                expect(transactionContext.isInTransaction).toBe(false);
                expect(transactionContext.transaction).toBeNull();
                expect(transactionContext.current).toBe(kysely);
            });
        });
    },
);
