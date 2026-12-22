/**
 * @module Semaphore
 */

import { NoOpSemaphoreAdapter } from "@/semaphore/implementations/adapters/no-op-semaphore-adapter/no-op-semaphore-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/no-op-semaphore-adapter"`
 * @group Implementations
 */
export type NoOpSemaphoreExports = {
    noOpSemaphore: NoOpSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpSemaphoreAdapter}.
 *
 * @returns A provider factory exposing the `noOpSemaphore` token.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/no-op-semaphore-adapter"`
 * @group Implementations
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
