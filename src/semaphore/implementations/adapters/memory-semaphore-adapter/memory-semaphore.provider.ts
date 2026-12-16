/**
 * @module Semaphore
 */

import { MemorySemaphoreAdapter } from "@/semaphore/implementations/adapters/memory-semaphore-adapter/memory-semaphore-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { ISemaphoreAdapterState } from "@/semaphore/contracts/_module-exports.js";

/**
 * Settings for {@link memorySemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/memory-semaphore-adapter"`
 * @group Implementations
 */
export type MemorySemaphoreProviderSettings =
    EnhancerSetting<MemorySemaphoreAdapter> & {
        /**
         * The map used to store semaphore state.
         */
        map?: Map<string, ISemaphoreAdapterState>;
    };

/**
 * The tokens exposed by {@link memorySemaphoreProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/memory-semaphore-adapter"`
 * @group Implementations
 */
export type MemorySemaphoreExports = {
    memorySemaphore: MemorySemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemorySemaphoreAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memorySemaphore` token.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/memory-semaphore-adapter"`
 * @group Implementations
 */
export function memorySemaphoreProvider(
    settings: MemorySemaphoreProviderSettings = {},
): ProviderFactory<MemorySemaphoreExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memorySemaphore: container.registerValue({
                label: MemorySemaphoreAdapter.name,
                enhance,
                value: new MemorySemaphoreAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
