import { MongoClient } from "mongodb";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MongodbTransactionAdapter } from "@/transaction-context/implementations/adapters/mongodb-transaction-adapter/_module-exports.js";
import { mongodbTransactionProvider } from "@/transaction-context/implementations/adapters/mongodb-transaction-provider/_module-exports.js";

describe(
    "function: mongodbTransactionProvider",
    { tags: ["Memory", "Implementations", "TransactionContext"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a MongoDB transaction adapter", async () => {
            const client = new MongoClient("mongodb://localhost:27017");
            const database = client.db("test");
            const clientToken = container.registerValue({
                label: "mongodbClient",
                value: client,
            });
            const databaseToken = container.registerValue({
                label: "mongodbDatabase",
                value: database,
            });
            const { mongodbTransaction } = container.registerProvider(
                mongodbTransactionProvider({
                    client: clientToken,
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(mongodbTransaction);

            expect(adapter).toBeInstanceOf(MongodbTransactionAdapter);

            await container.deInit();
            await client.close();
        });
    },
);
