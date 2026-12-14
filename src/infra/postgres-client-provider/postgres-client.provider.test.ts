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
import { postgresClientProvider } from "@/infra/postgres-client-provider/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: postgresClientProvider",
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
            "Should resolve a connected PostgreSQL client",
            async () => {
                const { postgresClient } = container.registerProvider(
                    postgresClientProvider({
                        host: startedContainer.getHost(),
                        port: startedContainer.getPort(),
                        database: startedContainer.getDatabase(),
                        user: startedContainer.getUsername(),
                        password: startedContainer.getPassword(),
                    }),
                );

                await container.init();

                const client = container.resolveOrFail(postgresClient);
                const result = await client.query("SELECT 1 AS value");

                expect(result.rows).toEqual([{ value: 1 }]);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
