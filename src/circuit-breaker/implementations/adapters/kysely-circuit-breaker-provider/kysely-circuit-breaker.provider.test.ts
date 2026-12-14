import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vitest";

import { CIRCUIT_BREAKER_STATE } from "@/circuit-breaker/contracts/_module-exports.js";
import { KyselyCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/kysely-circuit-breaker-adapter/_module-exports.js";
import { kyselyCircuitBreakerProvider } from "@/circuit-breaker/implementations/adapters/kysely-circuit-breaker-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

import type { KyselyCircuitBreakerTables } from "@/circuit-breaker/implementations/adapters/kysely-circuit-breaker-adapter/_module-exports.js";

describe(
    "function: kyselyCircuitBreakerProvider",
    { tags: ["Memory", "Implementations", "CircuitBreaker"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a Kysely circuit breaker adapter", async () => {
            const sqlite = new Sqlite(":memory:");
            const database = new Kysely<KyselyCircuitBreakerTables>({
                dialect: new SqliteDialect({
                    database: sqlite,
                }),
            });
            const databaseToken = container.registerValue({
                label: "kysely",
                value: database,
            });
            const { kyselyCircuitBreaker } = container.registerProvider(
                kyselyCircuitBreakerProvider({
                    database: databaseToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(kyselyCircuitBreaker);

            expect(adapter).toBeInstanceOf(KyselyCircuitBreakerAdapter);
            expect(await adapter.getState("key")).toBe(
                CIRCUIT_BREAKER_STATE.CLOSED,
            );

            await container.deInit();
            await database.destroy();
            sqlite.close();
        });
    },
);
