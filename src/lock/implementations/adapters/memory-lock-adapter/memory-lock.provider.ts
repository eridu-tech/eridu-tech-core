/**
 * @module Lock
 */

import { MemoryLockAdapter } from "@/lock/implementations/adapters/memory-lock-adapter/memory-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { ILockAdapterState } from "@/lock/contracts/_module-exports.js";

/**
 * Settings for {@link memoryLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/memory-lock-adapter"`
 * @group Implementations
 */
export type MemoryLockProviderSettings = {
    /**
     * The map used to store lock state.
     */
    map?: Map<string, ILockAdapterState>;
} & EnhancerSetting<MemoryLockAdapter>;

/**
 * The tokens exposed by {@link memoryLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/memory-lock-adapter"`
 * @group Implementations
 */
export type MemoryLockExports = {
    memoryLock: MemoryLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryLockAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/memory-lock-adapter"`
 * @group Implementations
 */
export function memoryLockProvider(
    settings: MemoryLockProviderSettings = {},
): ProviderFactory<MemoryLockExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memoryLock: container.registerValue({
                label: MemoryLockAdapter.name,
                enhance,
                value: new MemoryLockAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
