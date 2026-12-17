import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { sql } from "kysely";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { postgresKysleyProvider } from "@/infra/postgres-kysley-provider/_module-exports.js";
import { postgresPoolProvider } from "@/infra/postgres-pool-provider/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: postgresKysleyProvider",
    { tags: ["Postgres", "Implementations"] },
    () => {
        let startedContainer: StartedPostgreSqlContainer;
        let container: Container;

        beforeAll(async () => {
            startedContainer = await new PostgreSqlContainer(
                "postgres:17.5",
            ).start();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await startedContainer.stop();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should resolve a Kysely client backed by the PostgreSQL pool",
            async () => {
                const { postgresPool } = container.registerProvider(
                    postgresPoolProvider({
                        host: startedContainer.getHost(),
                        port: startedContainer.getPort(),
                        database: startedContainer.getDatabase(),
                        user: startedContainer.getUsername(),
                        password: startedContainer.getPassword(),
                    }),
                );
                const { postgresKysley } = container.registerProvider(
                    postgresKysleyProvider({ postgres: postgresPool }),
                );

                await container.init();

                const database = container.resolveOrFail(postgresKysley);
                const result = await sql<{ value: number }>`
                SELECT 1 AS value
            `.execute(database);

                expect(result.rows).toEqual([{ value: 1 }]);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
