import { NoOpSemaphoreAdapter } from "@/semaphore/impl/adapters/no-op-semaphore-adapter/no-op-semaphore.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSemaphoreProvider}.
 */
export type NoOpSemaphoreExports = {
    /**
     * The registered {@link NoOpSemaphoreAdapter}.
     */
    noOpSemaphore: NoOpSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpSemaphoreAdapter}.
 *
 * @returns A provider factory exposing the `noOpSemaphore` token.
 */
export function noOpSemaphoreProvider(): ProviderFactory<NoOpSemaphoreExports> {
    return (container) => {
        return {
            noOpSemaphore: container.registerValue({
                label: NoOpSemaphoreAdapter.name,
                value: new NoOpSemaphoreAdapter(),
            }),
        };
    };
}
