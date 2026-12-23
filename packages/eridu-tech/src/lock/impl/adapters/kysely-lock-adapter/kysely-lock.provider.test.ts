import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/derivables/_module-exports.js";
import {
    KyselyLockAdapter,
    kyselyLockProvider,
} from "@/lock/impl/adapters/kysely-lock-adapter/_module-exports.js";

import type { KyselyLockTables } from "@/lock/impl/adapters/kysely-lock-adapter/_module-exports.js";

describe("function: kyselyLockProvider", { tags: ["Memory", "Implementations", "Lock"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Kysely lock adapter", async () => {
        const sqlite = new Sqlite(":memory:");
        const database = new Kysely<KyselyLockTables>({
            dialect: new SqliteDialect({
                database: sqlite,
            }),
        });
        const databaseToken = container.registerValue({
            label: "kysely",
            value: database,
        });
        const { kyselyLock } = container.registerProvider(
            kyselyLockProvider({
                database: databaseToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(kyselyLock);

        expect(adapter).toBeInstanceOf(KyselyLockAdapter);
        expect(await adapter.acquire("key", "lockId", null)).toBe(true);

        await container.deInit();
        await database.destroy();
        sqlite.close();
    });
});
