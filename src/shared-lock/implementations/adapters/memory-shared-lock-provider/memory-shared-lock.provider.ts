/**
 * @module SharedLock
 */

import { MemorySharedLockAdapter } from "@/shared-lock/implementations/adapters/memory-shared-lock-adapter/memory-shared-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { MemorySharedLockData } from "@/shared-lock/implementations/adapters/memory-shared-lock-adapter/memory-shared-lock-adapter.js";

/**
 * Settings for {@link memorySharedLockProvider}.
 *
 * @group Implementations
 */
export type MemorySharedLockProviderSettings = {
    /**
     * The map used to store shared lock state.
     */
    map?: Map<string, MemorySharedLockData>;
} & EnhancerSetting<MemorySharedLockAdapter>;

/**
 * The tokens exposed by {@link memorySharedLockProvider}.
 *
 * @group Implementations
 */
export type MemorySharedLockExports = {
    memorySharedLock: MemorySharedLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemorySharedLockAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memorySharedLock` token.
 *
 * @group Implementations
 */
export function memorySharedLockProvider(
    settings: MemorySharedLockProviderSettings = {},
): ProviderFactory<MemorySharedLockExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memorySharedLock: container.registerValue({
                label: MemorySharedLockAdapter.name,
                enhance,
                value: new MemorySharedLockAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
