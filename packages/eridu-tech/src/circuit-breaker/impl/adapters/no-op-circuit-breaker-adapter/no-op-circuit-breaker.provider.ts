import { NoOpCircuitBreakerAdapter } from "@/circuit-breaker/impl/adapters/no-op-circuit-breaker-adapter/no-op-circuit-breaker.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpCircuitBreakerProvider}.
 */
export type NoOpCircuitBreakerExports = {
    /**
     * The registered {@link NoOpCircuitBreakerAdapter} instance.
     */
    noOpCircuitBreaker: NoOpCircuitBreakerAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link NoOpCircuitBreakerAdapter}.
 *
 * @returns A provider factory exposing the `noOpCircuitBreaker` token.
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
