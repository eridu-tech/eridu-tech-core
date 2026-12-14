import { beforeEach, describe, expect, test } from "vitest";

import { CIRCUIT_BREAKER_STATE } from "@/circuit-breaker/contracts/_module-exports.js";
import { NoOpCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/no-op-circuit-breaker-adapter/_module-exports.js";
import { noOpCircuitBreakerProvider } from "@/circuit-breaker/implementations/adapters/no-op-circuit-breaker-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: noOpCircuitBreakerProvider",
    { tags: ["Memory", "Implementations", "CircuitBreaker"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op circuit breaker adapter", async () => {
            const { noOpCircuitBreaker } = container.registerProvider(
                noOpCircuitBreakerProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpCircuitBreaker);

            expect(adapter).toBeInstanceOf(NoOpCircuitBreakerAdapter);
            expect(await adapter.getState("key")).toBe(
                CIRCUIT_BREAKER_STATE.CLOSED,
            );

            await container.deInit();
        });
    },
);
