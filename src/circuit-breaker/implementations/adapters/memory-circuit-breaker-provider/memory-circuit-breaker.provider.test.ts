import { beforeEach, describe, expect, test } from "vitest";

import { CIRCUIT_BREAKER_STATE } from "@/circuit-breaker/contracts/_module-exports.js";
import { MemoryCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/memory-circuit-breaker-adapter/_module-exports.js";
import { memoryCircuitBreakerProvider } from "@/circuit-breaker/implementations/adapters/memory-circuit-breaker-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: memoryCircuitBreakerProvider",
    { tags: ["Memory", "Implementations", "CircuitBreaker"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory circuit breaker adapter", async () => {
            const { memoryCircuitBreaker } = container.registerProvider(
                memoryCircuitBreakerProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryCircuitBreaker);

            expect(adapter).toBeInstanceOf(MemoryCircuitBreakerAdapter);
            expect(await adapter.getState("key")).toBe(
                CIRCUIT_BREAKER_STATE.CLOSED,
            );

            await container.deInit();
        });
    },
);
