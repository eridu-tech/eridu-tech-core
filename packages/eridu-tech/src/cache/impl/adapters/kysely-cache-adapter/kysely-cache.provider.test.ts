import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import {
    KyselyCacheAdapter,
    kyselyCacheProvider,
} from "@/cache/impl/adapters/kysely-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/_module-exports.js";

import type { KyselyCacheTables } from "@/cache/impl/adapters/kysely-cache-adapter/_module-exports.js";

describe("function: kyselyCacheProvider", { tags: ["Memory", "Impl", "Cache"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Kysely cache adapter", async () => {
        const sqlite = new Sqlite(":memory:");
        const database = new Kysely<KyselyCacheTables>({
            dialect: new SqliteDialect({
                database: sqlite,
            }),
        });
        const serdeToken = container.registerValue({
            label: "serde",
            value: new SuperJsonSerdeAdapter(),
        });
        const databaseToken = container.registerValue({
            label: "kysely",
            value: database,
        });
        const { kyselyCache } = container.registerProvider(
            kyselyCacheProvider<number>({
                database: databaseToken,
                serde: serdeToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(kyselyCache);
        await adapter.put("key", 1, null);

        expect(adapter).toBeInstanceOf(KyselyCacheAdapter);
        expect(await adapter.get("key")).toBe(1);

        await container.deInit();
        await database.destroy();
        sqlite.close();
    });
});
