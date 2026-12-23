import { MongoClient } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { CIRCUIT_BREAKER_STATE } from "@/circuit-breaker/contracts/_module-exports.js";
import {
    MongodbCircuitBreakerAdapter,
    mongodbCircuitBreakerProvider,
} from "@/circuit-breaker/impl/adapters/mongodb-circuit-breaker-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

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
                expect(await adapter.getState("key")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
