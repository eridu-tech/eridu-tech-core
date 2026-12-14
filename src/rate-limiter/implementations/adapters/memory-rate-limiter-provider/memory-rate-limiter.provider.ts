/**
 * @module RateLimiter
 */

import { MemoryRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/memory-rate-limiter-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MemoryRateLimiterAdapterSettings } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/memory-rate-limiter-adapter.js";

/**
 * Settings for {@link memoryRateLimiterProvider}.
 *
 * @group Implementations
 */
export type MemoryRateLimiterProviderSettings =
    MemoryRateLimiterAdapterSettings;

/**
 * The tokens exposed by {@link memoryRateLimiterProvider}.
 *
 * @group Implementations
 */
export type MemoryRateLimiterExports = {
    memoryRateLimiter: MemoryRateLimiterAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link MemoryRateLimiterAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryRateLimiter` token.
 *
 * @group Implementations
 */
export function memoryRateLimiterProvider(
    settings: MemoryRateLimiterProviderSettings = {},
): ProviderFactory<MemoryRateLimiterExports> {
    return (container) => {
        return {
            memoryRateLimiter: container.registerValue({
                label: MemoryRateLimiterAdapter.name,
                value: new MemoryRateLimiterAdapter(settings),
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
