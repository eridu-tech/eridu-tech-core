import { S3FileStorageAdapter } from "@/file-storage/impl/adapters/s3-file-storage-adapter/s3-file-storage.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { S3FileStorageAdapterSettings } from "@/file-storage/impl/adapters/s3-file-storage-adapter/s3-file-storage.adapter.js";

/**
 * Settings for {@link s3FileStorageProvider}.
 *
 * The `client` setting is a DI token resolved from the container.
 */
export type S3FileStorageProviderSettings = EnhancerSetting<S3FileStorageAdapter> &
    ToTokenDeps<Pick<S3FileStorageAdapterSettings, "client">> &
    Omit<S3FileStorageAdapterSettings, "client">;

/**
 * The tokens exposed by {@link s3FileStorageProvider}.
 */
export type S3FileStorageExports = {
    /** The {@link S3FileStorageAdapter} registered under the `s3FileStorage` token. */
    s3FileStorage: S3FileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link S3FileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `s3FileStorage` token.
 */
export function s3FileStorageProvider(
    settings: S3FileStorageProviderSettings,
): ProviderFactory<S3FileStorageExports> {
    const { client, enhance, ...rest } = settings;
    return (container) => {
        return {
            s3FileStorage: container.registerFactory({
                label: S3FileStorageAdapter.name,
                enhance,
                deps: {
                    client,
                },
                factory: (deps) => {
                    return new S3FileStorageAdapter({
                        client: deps.client,
                        ...rest,
                    });
                },
            }),
        };
    };
}
