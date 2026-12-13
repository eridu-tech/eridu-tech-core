import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";
import { kyselyTransactionProvider } from "@/transaction-context/implementations/adapters/kysely-transaction-provider/_module-exports.js";

describe(
    "function: kyselyTransactionProvider",
    { tags: ["Memory", "Implementations", "TransactionContext"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Kysely transaction adapter", async () => {
            const database = new Kysely({
                dialect: new SqliteDialect({
                    database: new Sqlite(":memory:"),
                }),
            });
            const databaseToken = container.registerValue({
                label: "kysely",
                value: database,
            });
            const { kyselyTransaction } = container.registerProvider(
                kyselyTransactionProvider({ database: databaseToken }),
            );

            await container.init();

            const adapter = container.resolveOrFail(kyselyTransaction);

            expect(adapter).toBeInstanceOf(KyselyTransactionAdapter);
            expect(adapter.client).toBe(database);

            await container.deInit();
        });
    },
);
