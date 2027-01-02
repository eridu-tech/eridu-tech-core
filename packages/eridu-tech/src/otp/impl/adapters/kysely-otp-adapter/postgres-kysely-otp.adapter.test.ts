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
import { KyselyOtpAdapter } from "@/otp/impl/adapters/kysely-otp-adapter/_module-exports.js";
import {
    createOtpAdapterCreateSettings,
    otpAdapterTestSuite,
} from "@/otp/impl/test-utilities/_module-exports.js";
import { WithKyselyTableName } from "@/test-utilities/impl/core/functions/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/impl/adapters/kysely-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/impl/core/_module-exports.js";

import type { KyselyOtpTables } from "@/otp/impl/adapters/kysely-otp-adapter/_module-exports.js";
import type { ITransactionContext } from "@/transaction-context/contracts/_module-exports.js";
import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { ColumnMetadata, TableMetadata } from "kysely";

const timeout = TimeSpan.fromMinutes(2);
describe(
    "postgres class: KyselyOtpAdapter",
    { tags: ["Postgres", "Adapters", "Impl", "Otp"] },
    () => {
        let container: StartedPostgreSqlContainer;
        let client: Pool;
        let database: Kysely<KyselyOtpTables>;
        let adapter: KyselyOtpAdapter;
        let tableNames: Record<keyof KyselyOtpTables, string>;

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
                otp: randomUUID(),
            };
            database = new Kysely<KyselyOtpTables>({
                dialect: new PostgresDialect({
                    pool: client,
                }),
                plugins: [new WithKyselyTableName(tableNames)],
            });
            adapter = new KyselyOtpAdapter({ database });
        });
        afterEach(async () => {
            await database.schema.dropTable("otp").ifExists().execute();
        });

        otpAdapterTestSuite({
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
            test("Should create otp table", async () => {
                await adapter.init();

                const tables = await database.introspection.getTables();

                expect(tables).toContainEqual(
                    expect.objectContaining<Partial<TableMetadata>>({
                        name: tableNames.otp,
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
            test("Should remove otp table", async () => {
                await adapter.init();
                await adapter.deInit();

                const tables = await database.introspection.getTables();

                expect(tables).not.toContainEqual(
                    expect.objectContaining<Partial<TableMetadata>>({
                        name: tableNames.otp,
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
            test("Should remove expired otps", async () => {
                await adapter.init();
                await adapter.create(
                    createOtpAdapterCreateSettings({
                        recipient: "expired",
                        expiresAt: new Date(Date.now() - 1000),
                    }),
                );
                await adapter.create(
                    createOtpAdapterCreateSettings({
                        recipient: "live",
                        expiresAt: new Date(Date.now() + 60_000),
                    }),
                );

                await adapter.removeAllExpired();

                const rows = await database.selectFrom("otp").select("otp.recipient").execute();

                expect(rows).toEqual([{ recipient: "live" }]);
            });
            test("Should remove no more than the configured number of expired otps", async () => {
                adapter = new KyselyOtpAdapter({
                    database,
                    removeAllExpiredLimit: 1,
                });
                await adapter.init();
                await adapter.create(
                    createOtpAdapterCreateSettings({
                        recipient: "a",
                        expiresAt: new Date(Date.now() - 2000),
                    }),
                );
                await adapter.create(
                    createOtpAdapterCreateSettings({
                        recipient: "b",
                        expiresAt: new Date(Date.now() - 1000),
                    }),
                );
                await adapter.create(
                    createOtpAdapterCreateSettings({
                        recipient: "c",
                        expiresAt: new Date(Date.now() + 60_000),
                    }),
                );

                await adapter.removeAllExpired();

                const rows = await database.selectFrom("otp").select("otp.recipient").execute();

                expect(rows).toHaveLength(2);
                expect(rows).not.toContainEqual({ recipient: "a" });
            });
        });
        describe("Transaction tests:", () => {
            let trxAdapter: KyselyOtpAdapter;
            let trxCtx: ITransactionContext<Kysely<KyselyOtpTables>>;
            beforeEach(async () => {
                trxCtx = new TransactionContext({
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    adapter: new KyselyTransactionAdapter({
                        database,
                    }),
                });
                trxAdapter = new KyselyOtpAdapter({
                    database: trxCtx,
                });
                await trxAdapter.init();
            });
            test("Should not persist changes when the transaction fails", async () => {
                try {
                    await trxCtx.run({
                        scope: async () => {
                            await trxAdapter.create(
                                createOtpAdapterCreateSettings({ recipient: "a" }),
                            );
                            await trxAdapter.create(
                                createOtpAdapterCreateSettings({ recipient: "b" }),
                            );
                            throw new Error("Transaction failure");
                        },
                    });
                } catch {
                    /* EMPTY */
                }

                const rows = await trxCtx.client
                    .selectFrom("otp")
                    .select("otp.recipient")
                    .execute();

                expect(rows.length).toBe(0);
            });
            test("Should persist changes when the transaction succeeds", async () => {
                await trxCtx.run({
                    scope: async () => {
                        await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "a" }));
                        await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "b" }));
                    },
                });

                const rows = await trxCtx.client
                    .selectFrom("otp")
                    .select("otp.recipient")
                    .execute();

                expect(rows.length).toBe(2);
            });
        });
    },
);
