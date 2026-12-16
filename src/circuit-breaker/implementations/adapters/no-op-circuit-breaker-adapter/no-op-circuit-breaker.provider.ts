/**
 * @module CircuitBreaker
 */

import { NoOpCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/no-op-circuit-breaker-adapter/no-op-circuit-breaker-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpCircuitBreakerProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/no-op-circuit-breaker-adapter"`
 * @group Implementations
 */
export type NoOpCircuitBreakerExports = {
    noOpCircuitBreaker: NoOpCircuitBreakerAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link NoOpCircuitBreakerAdapter}.
 *
 * @returns A provider factory exposing the `noOpCircuitBreaker` token.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/no-op-circuit-breaker-adapter"`
 * @group Implementations
 */
export function noOpCircuitBreakerProvider(): ProviderFactory<NoOpCircuitBreakerExports> {
    return (container) => {
        return {
            noOpCircuitBreaker: container.registerValue({
                label: NoOpCircuitBreakerAdapter.name,
                value: new NoOpCircuitBreakerAdapter(),
            }),
        };
    };
}
