import { WebdavFileStorageAdapter } from "@/file-storage/impl/adapters/webdav-file-storage-adapter/webdav-file-storage.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { WebdavFileStorageAdapterSettings } from "@/file-storage/impl/adapters/webdav-file-storage-adapter/webdav-file-storage.adapter.js";

/**
 * Settings for {@link webdavFileStorageProvider}.
 *
 * The `client` setting is a DI token resolved from the container.
 */
export type WebdavFileStorageProviderSettings = EnhancerSetting<WebdavFileStorageAdapter> &
    ToTokenDeps<Pick<WebdavFileStorageAdapterSettings, "client">> &
    Omit<WebdavFileStorageAdapterSettings, "client">;

/**
 * The tokens exposed by {@link webdavFileStorageProvider}.
 */
export type WebdavFileStorageExports = {
    /** The {@link WebdavFileStorageAdapter} registered under the `webdavFileStorage` token. */
    webdavFileStorage: WebdavFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link WebdavFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `webdavFileStorage` token.
 */
export function webdavFileStorageProvider(
    settings: WebdavFileStorageProviderSettings,
): ProviderFactory<WebdavFileStorageExports> {
    const { client, enhance, ...rest } = settings;
    return (container) => {
        return {
            webdavFileStorage: container.registerFactory({
                label: WebdavFileStorageAdapter.name,
                enhance,
                deps: {
                    client,
                },
                factory: (deps) => {
                    return new WebdavFileStorageAdapter({
                        client: deps.client,
                        ...rest,
                    });
                },
            }),
        };
    };
}
