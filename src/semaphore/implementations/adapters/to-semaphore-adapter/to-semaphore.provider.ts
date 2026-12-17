/**
 * @module Semaphore
 */

import { ToSemaphoreAdapter } from "@/semaphore/implementations/adapters/to-semaphore-adapter/to-semaphore-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Settings for {@link toSemaphoreProvider}.
 *
 * The `sharedLockAdapter` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/to-semaphore-adapter"`
 * @group Implementations
 */
export type ToSemaphoreProviderSettings =
    EnhancerSetting<ToSemaphoreAdapter> & {
        sharedLockAdapter: DiToken<ISharedLockAdapter>;
    };

/**
 * The tokens exposed by {@link toSemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/to-semaphore-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/semaphore/to-semaphore-adapter"`
 * @group Implementations
 */
export function toSemaphoreProvider(
    settings: ToSemaphoreProviderSettings,
): ProviderFactory<ToSemaphoreExports> {
    const { sharedLockAdapter, enhance } = settings;
    return (container) => {
        return {
            toSemaphore: container.registerFactory({
                label: ToSemaphoreAdapter.name,
                enhance,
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
