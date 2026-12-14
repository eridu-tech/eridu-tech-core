/**
 * @module Semaphore
 */

import { ToSemaphoreAdapter } from "@/semaphore/implementations/adapters/to-semaphore-adapter/to-semaphore-adapter.js";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Settings for {@link toSemaphoreProvider}.
 *
 * The `sharedLockAdapter` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type ToSemaphoreProviderSettings = WithTokenDeps<
    {
        sharedLockAdapter: ISharedLockAdapter;
    },
    "sharedLockAdapter"
>;

/**
 * The tokens exposed by {@link toSemaphoreProvider}.
 *
 * @group Implementations
 */
export type ToSemaphoreExports = {
    toSemaphore: ToSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link ToSemaphoreAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `toSemaphore` token.
 *
 * @group Implementations
 */
export function toSemaphoreProvider(
    settings: ToSemaphoreProviderSettings,
): ProviderFactory<ToSemaphoreExports> {
    const { sharedLockAdapter } = settings;
    return (container) => {
        return {
            toSemaphore: container.registerFactory({
                label: ToSemaphoreAdapter.name,
                deps: {
                    sharedLockAdapter,
                },
                factory: (deps) => {
                    return new ToSemaphoreAdapter(deps.sharedLockAdapter);
                },
            }),
        };
    };
}
