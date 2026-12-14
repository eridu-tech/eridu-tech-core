import { sql } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { sqliteKysleyProvider } from "@/infra/sqlite-kysley-provider/_module-exports.js";
import { sqliteProvider } from "@/infra/sqlite-provider/_module-exports.js";

describe(
    "function: sqliteKysleyProvider",
    { tags: ["Memory", "Implementations"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should resolve a Kysely client backed by the SQLite database", async () => {
            const { sqlite } = container.registerProvider(
                sqliteProvider({ filename: ":memory:" }),
            );
            const { sqliteKysley } = container.registerProvider(
                sqliteKysleyProvider({ sqlite }),
            );

            await container.init();

            const database = container.resolveOrFail(sqliteKysley);
            const result = await sql<{ value: number }>`
                SELECT 1 AS value
            `.execute(database);

            expect(result.rows).toEqual([{ value: 1 }]);

            await container.deInit();
        });
    },
);
