/**
 * @module FileStorage
 */

import { FsFileStorageAdapter } from "@/file-storage/implementations/adapters/fs-file-storage-adapter/fs-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { FsFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/fs-file-storage-adapter/fs-file-storage-adapter.js";

/**
 * Settings for {@link fsFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/fs-file-storage-adapter"`
 * @group Implementations
 */
export type FsFileStorageProviderSettings =
    EnhancerSetting<FsFileStorageAdapter> & FsFileStorageAdapterSettings;

/**
 * The tokens exposed by {@link fsFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/fs-file-storage-adapter"`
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
 * IMPORT_PATH: `"eridu-tech/file-storage/fs-file-storage-adapter"`
 * @group Implementations
 */
export function fsFileStorageProvider(
    settings: FsFileStorageProviderSettings = {},
): ProviderFactory<FsFileStorageExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            fsFileStorage: container.registerValue({
                label: FsFileStorageAdapter.name,
                enhance,
                value: new FsFileStorageAdapter(rest),
            }),
        };
    };
}
