import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { KyselySharedLockAdapter } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/_module-exports.js";
import { kyselySharedLockProvider } from "@/shared-lock/implementations/adapters/kysely-shared-lock-provider/_module-exports.js";

import type { KyselySharedLockTables } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/_module-exports.js";

describe(
    "function: kyselySharedLockProvider",
    { tags: ["Memory", "Implementations", "SharedLock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Kysely shared lock adapter", async () => {
            const sqlite = new Sqlite(":memory:");
            const database = new Kysely<KyselySharedLockTables>({
                dialect: new SqliteDialect({
                    database: sqlite,
                }),
            });
            const databaseToken = container.registerValue({
                label: "kysely",
                value: database,
            });
            const { kyselySharedLock } = container.registerProvider(
                kyselySharedLockProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(kyselySharedLock);

            expect(adapter).toBeInstanceOf(KyselySharedLockAdapter);
            expect(await adapter.acquireWriter("key", "lockId", null)).toBe(
                true,
            );

            await container.deInit();
            await database.destroy();
            sqlite.close();
        });
    },
);
