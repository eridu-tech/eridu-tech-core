/**
 * @module RateLimiter
 */

import { MemoryRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/memory-rate-limiter-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { MemoryRateLimiterAdapterSettings } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/memory-rate-limiter-adapter.js";

/**
 * Settings for {@link memoryRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/memory-rate-limiter-adapter"`
 * @group Implementations
 */
export type MemoryRateLimiterProviderSettings =
    MemoryRateLimiterAdapterSettings &
        EnhancerSetting<MemoryRateLimiterAdapter>;

/**
 * The tokens exposed by {@link memoryRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/memory-rate-limiter-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/rate-limiter/memory-rate-limiter-adapter"`
 * @group Implementations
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
