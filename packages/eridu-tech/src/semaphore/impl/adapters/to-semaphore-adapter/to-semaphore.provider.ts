import { ToSemaphoreAdapter } from "@/semaphore/impl/adapters/to-semaphore-adapter/to-semaphore.adapter.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Settings for {@link toSemaphoreProvider}.
 *
 * The `sharedLockAdapter` setting is a DI token resolved from the container.
 */
export type ToSemaphoreProviderSettings = EnhancerSetting<ToSemaphoreAdapter> & {
    /**
     * The DI token that resolves to the {@link ISharedLockAdapter} that provides the semaphore slots.
     */
    sharedLockAdapter: DiToken<ISharedLockAdapter>;
};

/**
 * The tokens exposed by {@link toSemaphoreProvider}.
 */
export type ToSemaphoreExports = {
    /**
     * The registered {@link ToSemaphoreAdapter}.
     */
    toSemaphore: ToSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link ToSemaphoreAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `toSemaphore` token.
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
