import { NoOpRateLimiterAdapter } from "@/rate-limiter/impl/adapters/no-op-rate-limiter-adapter/no-op-rate-limiter.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpRateLimiterProvider}.
 */
export type NoOpRateLimiterExports = {
    /**
     * The registered {@link NoOpRateLimiterAdapter} instance.
     */
    noOpRateLimiter: NoOpRateLimiterAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link NoOpRateLimiterAdapter}.
 *
 * @returns A provider factory exposing the `noOpRateLimiter` token.
 */
export function noOpRateLimiterProvider(): ProviderFactory<NoOpRateLimiterExports> {
    return (container) => {
        return {
            noOpRateLimiter: container.registerValue({
                label: NoOpRateLimiterAdapter.name,
                value: new NoOpRateLimiterAdapter(),
            }),
        };
    };
}
