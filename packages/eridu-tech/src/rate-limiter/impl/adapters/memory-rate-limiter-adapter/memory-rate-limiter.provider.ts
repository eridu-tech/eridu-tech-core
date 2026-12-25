import { MemoryRateLimiterAdapter } from "@/rate-limiter/impl/adapters/memory-rate-limiter-adapter/memory-rate-limiter.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MemoryRateLimiterAdapterSettings } from "@/rate-limiter/impl/adapters/memory-rate-limiter-adapter/memory-rate-limiter.adapter.js";

/**
 * Settings for {@link memoryRateLimiterProvider}.
 */
export type MemoryRateLimiterProviderSettings = EnhancerSetting<MemoryRateLimiterAdapter> &
    MemoryRateLimiterAdapterSettings;

/**
 * The tokens exposed by {@link memoryRateLimiterProvider}.
 */
export type MemoryRateLimiterExports = {
    /**
     * The registered {@link MemoryRateLimiterAdapter} instance.
     */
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
 */
export function memoryRateLimiterProvider(
    settings: MemoryRateLimiterProviderSettings = {},
): ProviderFactory<MemoryRateLimiterExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            memoryRateLimiter: container.registerValue({
                label: MemoryRateLimiterAdapter.name,
                enhance,
                value: new MemoryRateLimiterAdapter(rest),
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
