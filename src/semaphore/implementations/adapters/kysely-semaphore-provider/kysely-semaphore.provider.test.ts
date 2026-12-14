import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { KyselySemaphoreAdapter } from "@/semaphore/implementations/adapters/kysely-semaphore-adapter/_module-exports.js";
import { kyselySemaphoreProvider } from "@/semaphore/implementations/adapters/kysely-semaphore-provider/_module-exports.js";

import type { KyselySemaphoreTables } from "@/semaphore/implementations/adapters/kysely-semaphore-adapter/_module-exports.js";

describe(
    "function: kyselySemaphoreProvider",
    { tags: ["Memory", "Implementations", "Semaphore"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Kysely semaphore adapter", async () => {
            const sqlite = new Sqlite(":memory:");
            const database = new Kysely<KyselySemaphoreTables>({
                dialect: new SqliteDialect({
                    database: sqlite,
                }),
            });
            const databaseToken = container.registerValue({
                label: "kysely",
                value: database,
            });
            const { kyselySemaphore } = container.registerProvider(
                kyselySemaphoreProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(kyselySemaphore);

            expect(adapter).toBeInstanceOf(KyselySemaphoreAdapter);
            expect(
                await adapter.acquire({
                    key: "key",
                    slotId: "slotId",
                    limit: 1,
                    ttl: null,
                }),
            ).toBe(true);

            await container.deInit();
            await database.destroy();
            sqlite.close();
        });
    },
);
