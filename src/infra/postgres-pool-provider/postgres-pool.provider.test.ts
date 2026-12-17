import { PostgreSqlContainer } from "@testcontainers/postgresql";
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
import { postgresPoolProvider } from "@/infra/postgres-pool-provider/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: postgresPoolProvider",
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
            "Should resolve a working PostgreSQL pool",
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

                await container.init();

                const pool = container.resolveOrFail(postgresPool);
                const result = await pool.query("SELECT 1 AS value");

                expect(result.rows).toEqual([{ value: 1 }]);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
