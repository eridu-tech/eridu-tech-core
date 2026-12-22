/**
 * @module RateLimiter
 */

import { NoOpRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-adapter/no-op-rate-limiter-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/no-op-rate-limiter-adapter"`
 * @group Implementations
 */
export type NoOpRateLimiterExports = {
    noOpRateLimiter: NoOpRateLimiterAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link NoOpRateLimiterAdapter}.
 *
 * @returns A provider factory exposing the `noOpRateLimiter` token.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/no-op-rate-limiter-adapter"`
 * @group Implementations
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
