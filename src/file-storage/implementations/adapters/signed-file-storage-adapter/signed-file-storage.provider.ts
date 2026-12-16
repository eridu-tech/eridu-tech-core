/**
 * @module FileStorage
 */

import { SignedFileStorageAdapter } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/signed-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { SignedFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/signed-file-storage-adapter.js";

/**
 * Settings for {@link signedFileStorageProvider}.
 *
 * The `adapter` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/signed-file-storage-adapter"`
 * @group Implementations
 */
export type SignedFileStorageProviderSettings =
    EnhancerSetting<SignedFileStorageAdapter> &
        ToTokenDeps<Pick<SignedFileStorageAdapterSettings, "adapter">> &
        Omit<SignedFileStorageAdapterSettings, "adapter">;

/**
 * The tokens exposed by {@link signedFileStorageProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/signed-file-storage-adapter"`
 * @group Implementations
 */
export type SignedFileStorageExports = {
    signedFileStorage: SignedFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link SignedFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `signedFileStorage` token.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/signed-file-storage-adapter"`
 * @group Implementations
 */
export function signedFileStorageProvider(
    settings: SignedFileStorageProviderSettings,
): ProviderFactory<SignedFileStorageExports> {
    const { adapter, enhance, ...rest } = settings;
    return (container) => {
        return {
            signedFileStorage: container.registerFactory({
                label: SignedFileStorageAdapter.name,
                enhance,
                deps: {
                    adapter,
                },
                factory: (deps) => {
                    return new SignedFileStorageAdapter({
                        adapter: deps.adapter,
                        ...rest,
                    });
                },
            }),
        };
    };
}
