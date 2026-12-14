import { MongoClient } from "mongodb";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { CIRCUIT_BREAKER_STATE } from "@/circuit-breaker/contracts/_module-exports.js";
import { MongodbCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/mongodb-circuit-breaker-adapter/_module-exports.js";
import { mongodbCircuitBreakerProvider } from "@/circuit-breaker/implementations/adapters/mongodb-circuit-breaker-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MongodbServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: mongodbCircuitBreakerProvider",
    { tags: ["Mongodb", "Implementations", "CircuitBreaker"] },
    () => {
        const server = new MongodbServer();
        let client: MongoClient;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            client = new MongoClient(server.getSettings().url, {
                directConnection: true,
            });
            await client.connect();
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await client.close();
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a MongoDB circuit breaker adapter",
            async () => {
                const databaseToken = container.registerValue({
                    label: "mongodb",
                    value: client.db("test"),
                });
                const { mongodbCircuitBreaker } = container.registerProvider(
                    mongodbCircuitBreakerProvider({
                        database: databaseToken,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(mongodbCircuitBreaker);

                expect(adapter).toBeInstanceOf(MongodbCircuitBreakerAdapter);
                expect(await adapter.getState("key")).toBe(
                    CIRCUIT_BREAKER_STATE.CLOSED,
                );

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
