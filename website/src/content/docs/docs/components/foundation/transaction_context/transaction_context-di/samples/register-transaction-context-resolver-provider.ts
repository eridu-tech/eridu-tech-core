import Sqlite from "better-sqlite3";
import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { transactionContextResolverProvider } from "eridu-tech/transaction-context";
import { KyselyTransactionAdapter } from "eridu-tech/transaction-context/kysely-transaction-adapter";
import { MongodbTransactionAdapter } from "eridu-tech/transaction-context/mongodb-transaction-adapter";
import { Kysely, SqliteDialect } from "kysely";
import { MongoClient } from "mongodb";

import { container } from "./container.js";

const mongoClient = new MongoClient("mongodb://localhost:27017");
const mongoDatabase = mongoClient.db("DATABASE_NAME");

const mongodbTransactionAdapter = new MongodbTransactionAdapter({
    client: mongoClient,
    database: mongoDatabase,
});

const sqliteDatabase = new Kysely<any>({
    dialect: new SqliteDialect({ database: new Sqlite(":memory:") }),
});

const sqliteTransactionAdapter = new KyselyTransactionAdapter({
    database: sqliteDatabase,
});

export type Adapters = "primary" | "secondary";

const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);

const primary = container.registerValue({
    label: "mongodbTransactionAdapter",
    value: mongodbTransactionAdapter,
});

const secondary = container.registerValue({
    label: "sqliteTransactionAdapter",
    value: sqliteTransactionAdapter,
});

export const { transactionContextResolver: resolverToken } = container.registerProvider(
    transactionContextResolverProvider<Adapters>({
        adapters: {
            primary,
            secondary,
        },
        defaultAdapter: "primary",
        executionContext,
    }),
);
