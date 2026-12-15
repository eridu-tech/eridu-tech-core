import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { KyselyCacheAdapter } from "@/cache/implementations/adapters/kysely-cache-adapter/_module-exports.js";
import { kyselyCacheProvider } from "@/cache/implementations/adapters/kysely-cache-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";

import type { KyselyCacheTables } from "@/cache/implementations/adapters/kysely-cache-adapter/_module-exports.js";

describe(
    "function: kyselyCacheProvider",
    { tags: ["Memory", "Implementations", "Cache"] },
    () => {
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
                value: new SuperJsonSerde(),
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
    },
);
