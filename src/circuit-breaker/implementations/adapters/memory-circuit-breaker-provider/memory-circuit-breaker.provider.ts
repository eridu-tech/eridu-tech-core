/**
 * @module CircuitBreaker
 */

import { MemoryCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/memory-circuit-breaker-adapter/memory-circuit-breaker-adapter.js";

import type { MemoryCircuitBreakerAdapterSettings } from "@/circuit-breaker/implementations/adapters/memory-circuit-breaker-adapter/memory-circuit-breaker-adapter.js";
import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link memoryCircuitBreakerProvider}.
 *
 * @typeParam TMetrics - The type of the metrics tracked by the adapter.
 *
 * @group Implementations
 */
export type MemoryCircuitBreakerProviderSettings =
    MemoryCircuitBreakerAdapterSettings;

/**
 * The tokens exposed by {@link memoryCircuitBreakerProvider}.
 *
 * @typeParam TMetrics - The type of the metrics tracked by the adapter.
 *
 * @group Implementations
 */
export type MemoryCircuitBreakerExports<TMetrics = unknown> = {
    memoryCircuitBreaker: MemoryCircuitBreakerAdapter<TMetrics>;
};

/**
 * Creates a provider factory that registers a
 * {@link MemoryCircuitBreakerAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @typeParam TMetrics - The type of the metrics tracked by the adapter.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryCircuitBreaker` token.
 *
 * @group Implementations
 */
export function memoryCircuitBreakerProvider<TMetrics = unknown>(
    settings: MemoryCircuitBreakerProviderSettings = {},
): ProviderFactory<MemoryCircuitBreakerExports<TMetrics>> {
    return (container) => {
        return {
            memoryCircuitBreaker: container.registerValue({
                label: MemoryCircuitBreakerAdapter.name,
                value: new MemoryCircuitBreakerAdapter<TMetrics>(settings),
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
