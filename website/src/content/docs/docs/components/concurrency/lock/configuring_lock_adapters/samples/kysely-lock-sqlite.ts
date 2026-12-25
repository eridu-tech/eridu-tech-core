import Sqlite from "better-sqlite3";
import { KyselyLockAdapter } from "eridu-tech/lock/kysely-lock-adapter";
import { Kysely, SqliteDialect } from "kysely";

import { createTransactionContext } from "./kysely-lock-adapter-setup.js";

const database = new Sqlite("DATABASE_NAME.db");
const kysely = new Kysely<any>({
    dialect: new SqliteDialect({
        database,
    }),
});
const transactionContext = createTransactionContext(kysely);
export const kyselyLockAdapter = new KyselyLockAdapter({
    database: transactionContext,
});

// You need initialize the adapter once before using it.
// During the initialization the schema will be created
await kyselyLockAdapter.init();
