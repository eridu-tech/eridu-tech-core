import { randomUUID } from "node:crypto";

import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
    vi,
} from "vite-plus/test";

import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { KyselyOttAdapter } from "@/ott/impl/adapters/kysely-ott-adapter/_module-exports.js";
import {
    createOttAdapterCreateSettings,
    ottAdapterTestSuite,
} from "@/ott/impl/test-utilities/_module-exports.js";
import { WithKyselyTableName } from "@/test-utilities/impl/core/functions/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/impl/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/impl/core/_module-exports.js";

import type { KyselyOttTables } from "@/ott/impl/adapters/kysely-ott-adapter/_module-exports.js";
import type { ITransactionContext } from "@/transaction-context/contracts/_module-exports.js";
import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { ColumnMetadata, TableMetadata } from "kysely";

const timeout = TimeSpan.fromMinutes(2);
describe(
    "postgres class: KyselyOttAdapter",
    { tags: ["Postgres", "Adapters", "Impl", "Ott"] },
    () => {
        let container: StartedPostgreSqlContainer;
        let client: Pool;
        let database: Kysely<KyselyOttTables>;
        let adapter: KyselyOttAdapter;
        let tableNames: Record<keyof KyselyOttTables, string>;

        beforeAll(async () => {
            container = await new PostgreSqlContainer("postgres:17.5").start();
            client = new Pool({
                database: container.getDatabase(),
                host: container.getHost(),
                user: container.getUsername(),
                port: container.getPort(),
                password: container.getPassword(),
                max: 10,
            });
        }, timeout.toMilliseconds());
        afterAll(async () => {
            await client.end();
            await container.stop();
        }, timeout.toMilliseconds());
        beforeEach(() => {
            vi.clearAllMocks();
            vi.resetAllMocks();
            tableNames = {
                ott: randomUUID(),
            };
            database = new Kysely<KyselyOttTables>({
                dialect: new PostgresDialect({
                    pool: client,
                }),
                plugins: [new WithKyselyTableName(tableNames)],
            });
            adapter = new KyselyOttAdapter({ database });
        });
        afterEach(async () => {
            await database.schema.dropTable("ott").ifExists().execute();
        });

        ottAdapterTestSuite({
            createAdapter: async () => {
                await adapter.init();
                return adapter;
            },
            test,
            beforeEach,
            expect,
            describe,
        });
        describe("method: init", () => {
            test("Should create ott table", async () => {
                await adapter.init();

                const tables = await database.introspection.getTables();

                expect(tables).toContainEqual(
                    expect.objectContaining<Partial<TableMetadata>>({
                        name: tableNames.ott,
                        // oxlint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument
                        columns: expect.arrayContaining<Partial<ColumnMetadata>>([
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "recipient",
                                dataType: "varchar",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "purpose",
                                dataType: "varchar",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "codeHash",
                                dataType: "varchar",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "consumed",
                                dataType: "int4",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "attempts",
                                dataType: "int4",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "maxAttempt",
                                dataType: "int4",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                            expect.objectContaining<Partial<ColumnMetadata>>({
                                name: "expiresAt",
                                dataType: "int8",
                                isNullable: false,
                                hasDefaultValue: false,
                            }),
                        ] as Array<Partial<ColumnMetadata>>),
                    }),
                );
            });
            test("Should not throw error when called multiple times", async () => {
                await adapter.init();

                const promise = adapter.init();

                await expect(promise).resolves.toBeUndefined();
            });
        });
        describe("method: deInit", () => {
            test("Should remove ott table", async () => {
                await adapter.init();
                await adapter.deInit();

                const tables = await database.introspection.getTables();

                expect(tables).not.toContainEqual(
                    expect.objectContaining<Partial<TableMetadata>>({
                        name: tableNames.ott,
                    }),
                );
            });
            test("Should not throw error when called multiple times", async () => {
                await adapter.init();
                await adapter.deInit();

                const promise = adapter.deInit();

                await expect(promise).resolves.toBeUndefined();
            });
            test("Should not throw error when called before init", async () => {
                const promise = adapter.deInit();

                await expect(promise).resolves.toBeUndefined();
            });
        });
        describe("method: removeAllExpired", () => {
            test("Should remove expired otts", async () => {
                await adapter.init();
                await adapter.create(
                    createOttAdapterCreateSettings({
                        recipient: "expired",
                        expiresAt: new Date(Date.now() - 1000),
                    }),
                );
                await adapter.create(
                    createOttAdapterCreateSettings({
                        recipient: "live",
                        expiresAt: new Date(Date.now() + 60_000),
                    }),
                );

                await adapter.removeAllExpired();

                const rows = await database.selectFrom("ott").select("ott.recipient").execute();

                expect(rows).toEqual([{ recipient: "live" }]);
            });
            test("Should remove no more than the configured number of expired otts", async () => {
                adapter = new KyselyOttAdapter({
                    database,
                    removeAllExpiredLimit: 1,
                });
                await adapter.init();
                await adapter.create(
                    createOttAdapterCreateSettings({
                        recipient: "a",
                        expiresAt: new Date(Date.now() - 2000),
                    }),
                );
                await adapter.create(
                    createOttAdapterCreateSettings({
                        recipient: "b",
                        expiresAt: new Date(Date.now() - 1000),
                    }),
                );
                await adapter.create(
                    createOttAdapterCreateSettings({
                        recipient: "c",
                        expiresAt: new Date(Date.now() + 60_000),
                    }),
                );

                await adapter.removeAllExpired();

                const rows = await database.selectFrom("ott").select("ott.recipient").execute();

                expect(rows).toHaveLength(2);
                expect(rows).not.toContainEqual({ recipient: "a" });
            });
        });
        describe("Transaction tests:", () => {
            let trxAdapter: KyselyOttAdapter;
            let trxCtx: ITransactionContext<Kysely<KyselyOttTables>>;
            beforeEach(async () => {
                trxCtx = new TransactionContext({
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    adapter: new KyselyTransactionAdapter({
                        database,
                    }),
                });
                trxAdapter = new KyselyOttAdapter({
                    database: trxCtx,
                });
                await trxAdapter.init();
            });
            test("Should not persist changes when the transaction fails", async () => {
                try {
                    await trxCtx.run({
                        scope: async () => {
                            await trxAdapter.create(
                                createOttAdapterCreateSettings({ recipient: "a" }),
                            );
                            await trxAdapter.create(
                                createOttAdapterCreateSettings({ recipient: "b" }),
                            );
                            throw new Error("Transaction failure");
                        },
                    });
                } catch {
                    /* EMPTY */
                }

                const rows = await trxCtx.client
                    .selectFrom("ott")
                    .select("ott.recipient")
                    .execute();

                expect(rows.length).toBe(0);
            });
            test("Should persist changes when the transaction succeeds", async () => {
                await trxCtx.run({
                    scope: async () => {
                        await trxAdapter.create(createOttAdapterCreateSettings({ recipient: "a" }));
                        await trxAdapter.create(createOttAdapterCreateSettings({ recipient: "b" }));
                    },
                });

                const rows = await trxCtx.client
                    .selectFrom("ott")
                    .select("ott.recipient")
                    .execute();

                expect(rows.length).toBe(2);
            });
        });
    },
);
