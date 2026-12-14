/**
 * @module FileStorage
 */

import { FsFileStorageAdapter } from "@/file-storage/implementations/adapters/fs-file-storage-adapter/fs-file-storage-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { FsFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/fs-file-storage-adapter/fs-file-storage-adapter.js";

/**
 * The tokens exposed by {@link fsFileStorageProvider}.
 *
 * @group Implementations
 */
export type FsFileStorageExports = {
    fsFileStorage: FsFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link FsFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `fsFileStorage` token.
 *
 * @group Implementations
 */
export function fsFileStorageProvider(
    settings: FsFileStorageAdapterSettings = {},
): ProviderFactory<FsFileStorageExports> {
    return (container) => {
        return {
            fsFileStorage: container.registerValue({
                label: FsFileStorageAdapter.name,
                value: new FsFileStorageAdapter(settings),
            }),
        };
    };
}
