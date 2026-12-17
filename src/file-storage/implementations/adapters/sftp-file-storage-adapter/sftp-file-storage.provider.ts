/**
 * @module FileStorage
 */

import { SftpFileStorageAdapter } from "@/file-storage/implementations/adapters/sftp-file-storage-adapter/sftp-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { SftpFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/sftp-file-storage-adapter/sftp-file-storage-adapter.js";

/**
 * Settings for {@link sftpFileStorageProvider}.
 *
 * The `pool` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/sftp-file-storage-adapter"`
 * @group Implementations
 */
export type SftpFileStorageProviderSettings =
    EnhancerSetting<SftpFileStorageAdapter> &
        ToTokenDeps<Pick<SftpFileStorageAdapterSettings, "pool">> &
        Omit<SftpFileStorageAdapterSettings, "pool">;

/**
 * The tokens exposed by {@link sftpFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/sftp-file-storage-adapter"`
 * @group Implementations
 */
export type SftpFileStorageExports = {
    sftpFileStorage: SftpFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link SftpFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sftpFileStorage` token.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/sftp-file-storage-adapter"`
 * @group Implementations
 */
export function sftpFileStorageProvider(
    settings: SftpFileStorageProviderSettings,
): ProviderFactory<SftpFileStorageExports> {
    const { pool, enhance, ...rest } = settings;
    return (container) => {
        return {
            sftpFileStorage: container.registerFactory({
                label: SftpFileStorageAdapter.name,
                enhance,
                deps: {
                    pool,
                },
                factory: (deps) => {
                    return new SftpFileStorageAdapter({
                        pool: deps.pool,
                        ...rest,
                    });
                },
            }),
        };
    };
}
