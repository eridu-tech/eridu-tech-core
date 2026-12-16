/**
 * @module FileStorage
 */

import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/memory-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { MemoryFile } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/memory-file-storage-adapter.js";

/**
 * Settings for {@link memoryFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/memory-file-storage-adapter"`
 * @group Implementations
 */
export type MemoryFileStorageProviderSettings =
    EnhancerSetting<MemoryFileStorageAdapter> & {
        /**
         * Map that stores the files. A new `Map` is used when it is omitted.
         */
        map?: Map<string, MemoryFile>;
    };

/**
 * The tokens exposed by {@link memoryFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/memory-file-storage-adapter"`
 * @group Implementations
 */
export type MemoryFileStorageExports = {
    memoryFileStorage: MemoryFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryFileStorageAdapter}.
 *
 * The stored files are cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryFileStorage` token.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/memory-file-storage-adapter"`
 * @group Implementations
 */
export function memoryFileStorageProvider(
    settings: MemoryFileStorageProviderSettings = {},
): ProviderFactory<MemoryFileStorageExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memoryFileStorage: container.registerValue({
                label: MemoryFileStorageAdapter.name,
                enhance,
                value: new MemoryFileStorageAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
