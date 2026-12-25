import Sqlite from "better-sqlite3";
import { KyselyCacheAdapter } from "eridu-tech/cache/kysely-cache-adapter";
import { Kysely, SqliteDialect } from "kysely";

import { serde } from "./kysely-cache-adapter-setup.js";

const database = new Sqlite("DATABASE_NAME.db");
const kysely = new Kysely<any>({
    dialect: new SqliteDialect({
        database,
    }),
});
export const kyselyCacheAdapter = new KyselyCacheAdapter({
    database: kysely,
    serde,
});

// You need initialize the adapter once before using it.
// During the initialization the schema will be created
await kyselyCacheAdapter.init();
