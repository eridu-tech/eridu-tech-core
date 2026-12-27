import { resolveOneOrMore } from "@/utilities/impl/core/_module-exports.js";

import type { ICodec } from "@/codec/contracts/_module-exports.js";
import type {
    IFileUrlAdapter,
    FileAdapterSignedDownloadUrlSettings,
    FileAdapterSignedUploadUrlSettings,
} from "@/file-storage/contracts/_module-exports.js";
import type { IFileUrlSigner } from "@/http-router/contracts/_module-exports.js";
import type {
    downloadPayloadSchema,
    uploadPayloadSchema,
} from "@/http-router/impl/core/file-storage-endpoints/file-storage-endpoints.js";
import type { OneOrMore } from "@/utilities/impl/core/_module-exports.js";
import type * as v from "valibot";

/**
 * Configuration for {@link FileUrlAdapter}.
 */
export type FileUrlAdapterSettings = {
    /**
     * Signer used to sign URL payloads.
     */
    signer: IFileUrlSigner;

    /**
     * Codec used to encode signed URL payloads.
     */
    codec: ICodec<string, string>;

    /**
     * Base URL where the file storage endpoints are mounted.
     */
    serverUrl: string;

    /**
     * Route prefix where the file storage endpoints are mounted.
     */
    prefix: string;

    publicKeyPrefixes?: OneOrMore<string>;
};

/**
 * URL adapter that generates signed download and upload URLs for file storage
 * endpoints.
 *
 * Each URL points to the matching endpoint and carries an encoded JSON payload
 * containing the file key, expiration, settings, and signature.
 */
export class FileUrlAdapter implements IFileUrlAdapter {
    readonly #signer: IFileUrlSigner;
    readonly #codec: ICodec<string, string>;
    readonly #serverUrl: string;
    readonly #prefix: string;
    readonly #publicKeyPrefixes: Array<string>;

    /**
     * Creates a new {@link FileUrlAdapter}.
     *
     * @param settings - Configuration providing the signer, codec, and endpoint location
     */
    constructor(settings: FileUrlAdapterSettings) {
        const { signer, codec, serverUrl, prefix, publicKeyPrefixes = [] } = settings;

        this.#publicKeyPrefixes = resolveOneOrMore(publicKeyPrefixes);
        this.#signer = signer;
        this.#codec = codec;
        this.#serverUrl = serverUrl;
        this.#prefix = prefix;
    }

    getPublicUrl(key: string): Promise<string> {
        const isPublic = this.#publicKeyPrefixes.some((prefix) => key.startsWith(prefix));
        if (!isPublic) {
            throw new Error(`Key "${key}" is not publicly accessible`);
        }

        return Promise.resolve(
            `${this.#serverUrl}/${this.#prefix}/public/${this.#codec.encode(key)}`,
        );
    }

    /**
     * Generates a signed download URL for the given file key.
     *
     * @param key - The file key to download
     * @param settings - Download constraints such as expiration and content headers
     * @returns A signed download URL
     */
    async getSignedDownloadUrl(
        key: string,
        settings: FileAdapterSignedDownloadUrlSettings,
    ): Promise<string> {
        const partialPayload: Omit<v.InferOutput<typeof downloadPayloadSchema>, "signature"> = {
            key,
            ...settings,
        };
        const signature = await this.#signer.signature(partialPayload);
        const payload: v.InferOutput<typeof downloadPayloadSchema> = {
            ...partialPayload,
            signature,
        };
        return `${this.#serverUrl}/${this.#prefix}/download/${this.#codec.encode(JSON.stringify(payload))}`;
    }

    /**
     * Generates a signed upload URL for the given file key.
     *
     * @param key - The file key to upload
     * @param settings - Upload constraints such as expiration and content type
     * @returns A signed upload URL
     */
    async getSignedUploadUrl(
        key: string,
        settings: FileAdapterSignedUploadUrlSettings,
    ): Promise<string> {
        const partialPayload: Omit<v.InferOutput<typeof uploadPayloadSchema>, "signature"> = {
            key,
            ...settings,
        };
        const signature = await this.#signer.signature(partialPayload);
        const payload: v.InferOutput<typeof uploadPayloadSchema> = {
            ...partialPayload,
            signature,
        };
        return `${this.#serverUrl}/${this.#prefix}/upload/${this.#codec.encode(JSON.stringify(payload))}`;
    }
}
