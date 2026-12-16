/**
 * @module FileStorage
 */

import { WebdavFileStorageAdapter } from "@/file-storage/implementations/adapters/webdav-file-storage-adapter/webdav-file-storage-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { WebdavFileStorageAdapterSettings } from "@/file-storage/implementations/adapters/webdav-file-storage-adapter/webdav-file-storage-adapter.js";

/**
 * Settings for {@link webdavFileStorageProvider}.
 *
 * The `client` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type WebdavFileStorageProviderSettings = ToTokenDeps<
    Pick<WebdavFileStorageAdapterSettings, "client">
> &
    Omit<WebdavFileStorageAdapterSettings, "client"> &
    EnhancerSetting<WebdavFileStorageAdapter>;

/**
 * The tokens exposed by {@link webdavFileStorageProvider}.
 *
 * @group Implementations
 */
export type WebdavFileStorageExports = {
    webdavFileStorage: WebdavFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link WebdavFileStorageAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `webdavFileStorage` token.
 *
 * @group Implementations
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
