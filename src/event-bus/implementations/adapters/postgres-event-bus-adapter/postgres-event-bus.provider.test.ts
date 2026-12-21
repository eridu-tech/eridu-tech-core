import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { diToken } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import {
    PostgresEventBusAdapter,
    postgresEventBusProvider,
} from "@/event-bus/implementations/adapters/postgres-event-bus-adapter/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: postgresEventBusProvider",
    { tags: ["Postgres", "Implementations", "EventBus"] },
    () => {
        let startedContainer: StartedPostgreSqlContainer;
        let client: Client;
        let container: Container;

        beforeAll(async () => {
            startedContainer = await new PostgreSqlContainer(
                "postgres:17.5",
            ).start();
            client = new Client({
                host: startedContainer.getHost(),
                port: startedContainer.getPort(),
                database: startedContainer.getDatabase(),
                user: startedContainer.getUsername(),
                password: startedContainer.getPassword(),
            });
            await client.connect();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await client.end();
            await startedContainer.stop();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a PostgreSQL event bus adapter",
            async () => {
                const clientToken = container.registerValue({
                    label: "postgres",
                    value: client,
                });
                const serdeToken = container.registerValue({
                    label: "serde",
                    value: new SuperJsonSerde(),
                });
                const executionContextToken =
                    diToken<IExecutionContext>("executionContext");
                const transactionContextToken =
                    diToken<ITransactionHooks>("transactionContext");
                const { postgresEventBus } = container.registerProvider(
                    postgresEventBusProvider({
                        client: clientToken,
                        serde: serdeToken,
                        executionContext: executionContextToken,
                        transactionContext: transactionContextToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(postgresEventBus);
                await adapter.dispatch("event", { value: 1 });

                expect(adapter).toBeInstanceOf(PostgresEventBusAdapter);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
