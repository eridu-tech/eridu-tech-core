import { Base64UrlCodecAdapter } from "@/codec/impl/adapters/base-64-url-codec-adapter/_module-exports.js";
import {
    FileUrlSigner,
    fileStorageEndpoints,
} from "@/http-router/impl/core/file-storage-endpoints/_module.js";

import type { DiToken, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IFileStorageAdapter } from "@/file-storage/contracts/_module-exports.js";
import type { IHttpRouterBase } from "@/http-router/contracts/_module-exports.js";

/**
 * Settings for {@link fileStorageEndpointsProvider}.
 *
 * `httpRouter` and `adapter` are DI tokens.
 */
export type FileStorageEndpointsProviderSettings = {
    /**
     * Route prefix for the upload, download, and public endpoints.
     */
    prefix: string;

    /**
     * Secret used by {@link FileUrlSigner} to sign and verify URL payloads.
     */
    secret: string;

    /**
     * DI token that resolves the HTTP router receiving the endpoints.
     */
    httpRouter: DiToken<IHttpRouterBase>;

    /**
     * DI token that resolves the file storage adapter.
     */
    adapter: DiToken<IFileStorageAdapter>;
};

/**
 * Tokens exposed by {@link fileStorageEndpointsProvider}.
 */
export type FileStorageEndpointsExports = Record<string, never>;

/**
 * Creates a provider factory that registers the file storage endpoints on the
 * configured HTTP router after container initialization.
 *
 * @param settings - Provider settings with DI tokens for the router and storage adapter, plus the signing secret and prefix
 * @returns A provider factory that exposes no tokens
 */
export function fileStorageEndpointsProvider(
    settings: FileStorageEndpointsProviderSettings,
): ProviderFactory<FileStorageEndpointsExports> {
    const { prefix, secret, httpRouter, adapter } = settings;
    const codec = new Base64UrlCodecAdapter();
    const signer = new FileUrlSigner(secret);
    return (container) => {
        container.onAfterInit({ httpRouter, adapter }, (deps) => {
            fileStorageEndpoints({
                prefix,
                signer,
                codec,
                httpRouter: deps.httpRouter,
                adapter: deps.adapter,
            });
        });
        return {};
    };
}
