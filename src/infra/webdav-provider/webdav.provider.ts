/**
 * @module Infra
 */

import { createClient } from "webdav";

import type { WebDAVClient, WebDAVClientOptions } from "webdav";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link webdavProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/webdav-provider"`
 * @group Implementations
 */
export type WebdavProviderSettings = {
    /**
     * The WebDAV server URL.
     */
    url: string;

    /**
     * The options passed to `createClient`.
     */
    options?: WebDAVClientOptions;
} & EnhancerSetting<WebDAVClient>;

/**
 * The tokens exposed by {@link webdavProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/webdav-provider"`
 * @group Implementations
 */
export type WebdavExports = {
    webdav: WebDAVClient;
};

/**
 * Creates a provider factory that registers a WebDAV client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `webdav` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/webdav-provider"`
 * @group Implementations
 */
export function webdavProvider(
    settings: WebdavProviderSettings,
): ProviderFactory<WebdavExports> {
    const { url, options, enhance } = settings;
    return (container) => {
        return {
            webdav: container.registerValue({
                label: "WebDAVClient",
                enhance,
                value: createClient(url, options),
            }),
        };
    };
}
