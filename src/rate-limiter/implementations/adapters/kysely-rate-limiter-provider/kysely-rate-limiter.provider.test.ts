import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { KyselyRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/kysely-rate-limiter-adapter/_module-exports.js";
import { kyselyRateLimiterProvider } from "@/rate-limiter/implementations/adapters/kysely-rate-limiter-provider/_module-exports.js";

import type { KyselyRateLimiterTables } from "@/rate-limiter/implementations/adapters/kysely-rate-limiter-adapter/_module-exports.js";

describe(
    "function: kyselyRateLimiterProvider",
    { tags: ["Memory", "Implementations", "RateLimiter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Kysely rate limiter adapter", async () => {
            const sqlite = new Sqlite(":memory:");
            const database = new Kysely<KyselyRateLimiterTables>({
                dialect: new SqliteDialect({
                    database: sqlite,
                }),
            });
            const databaseToken = container.registerValue({
                label: "kysely",
                value: database,
            });
            const { kyselyRateLimiter } = container.registerProvider(
                kyselyRateLimiterProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(kyselyRateLimiter);
            const state = await adapter.updateState("key", 1);

            expect(adapter).toBeInstanceOf(KyselyRateLimiterAdapter);
            expect(state.success).toBe(true);

            await container.deInit();
            await database.destroy();
            sqlite.close();
        });
    },
);
