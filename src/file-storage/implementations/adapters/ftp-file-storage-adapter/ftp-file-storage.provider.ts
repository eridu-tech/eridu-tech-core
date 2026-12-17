/**
 * @module FileStorage
 */

import { FtpFileStorageAdapter } from "@/file-storage/implementations/adapters/ftp-file-storage-adapter/ftp-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { FtpFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/ftp-file-storage-adapter/ftp-file-storage-adapter.js";

/**
 * Settings for {@link ftpFileStorageProvider}.
 *
 * The `pool` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/ftp-file-storage-adapter"`
 * @group Implementations
 */
export type FtpFileStorageProviderSettings =
    EnhancerSetting<FtpFileStorageAdapter> &
        ToTokenDeps<Pick<FtpFileStorageAdapterSettings, "pool">> &
        Omit<FtpFileStorageAdapterSettings, "pool">;

/**
 * The tokens exposed by {@link ftpFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/ftp-file-storage-adapter"`
 * @group Implementations
 */
export type FtpFileStorageExports = {
    ftpFileStorage: FtpFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link FtpFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `ftpFileStorage` token.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/ftp-file-storage-adapter"`
 * @group Implementations
 */
export function ftpFileStorageProvider(
    settings: FtpFileStorageProviderSettings,
): ProviderFactory<FtpFileStorageExports> {
    const { pool, enhance, ...rest } = settings;
    return (container) => {
        return {
            ftpFileStorage: container.registerFactory({
                label: FtpFileStorageAdapter.name,
                enhance,
                deps: {
                    pool,
                },
                factory: (deps) => {
                    return new FtpFileStorageAdapter({
                        pool: deps.pool,
                        ...rest,
                    });
                },
            }),
        };
    };
}
