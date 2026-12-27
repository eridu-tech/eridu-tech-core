import * as v from "valibot";

import { FileSize } from "@/file-size/impl/core/_module-exports.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpRes } from "@/http-router/impl/core/http-router/_module.js";

import type { ICodec, IDecoder } from "@/codec/contracts/_module-exports.js";
import type {
    FileAdapterStream,
    IFileStorageAdapter,
} from "@/file-storage/contracts/_module-exports.js";
import type { IFileUrlSigner, IHttpRouterBase } from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
const uploadHeadersSchema = v.object({
    "content-length": v.optional(
        v.pipe(
            v.string(),
            v.toNumber(),
            v.number(),
            v.transform((bytes) => FileSize.fromBytes(bytes)),
        ),
    ),
});

/**
 * @internal
 */
export const uploadPayloadSchema = v.object({
    key: v.string(),
    expirationInSeconds: v.number(),
    contentType: v.nullable(v.string()),
    signature: v.string(),
});

/**
 * @internal
 */
const createUploadParamsSchema = (decoder: IDecoder<string, string>) =>
    v.object({
        payload: v.pipe(
            v.string(),
            v.transform((value) => decoder.decode(value)),
            v.parseJson(),
            uploadPayloadSchema,
        ),
    });

/**
 * @internal
 */
export const downloadPayloadSchema = v.object({
    key: v.string(),
    expirationInSeconds: v.number(),
    contentType: v.nullable(v.string()),
    contentDisposition: v.nullable(v.string()),
    signature: v.string(),
});

/**
 * @internal
 */
const createDownloadParamsSchema = (decoder: IDecoder<string, string>) =>
    v.object({
        payload: v.pipe(
            v.string(),
            v.transform((value) => decoder.decode(value)),
            v.parseJson(),
            downloadPayloadSchema,
        ),
    });

/**
 * @internal
 */
const createPublicParamsSchema = (decoder: IDecoder<string, string>) =>
    v.object({
        key: v.pipe(
            v.string(),
            v.transform((value) => decoder.decode(value)),
        ),
    });

/**
 * Settings for {@link fileStorageEndpoints}.
 */
export type FileStorageEndpointsSettings = {
    /**
     * Route prefix for the upload and download endpoints.
     */
    prefix: string;

    /**
     * Signer used to verify route payload signatures.
     */
    signer: IFileUrlSigner;

    /**
     * Codec used to decode route payloads before validation.
     */
    codec: ICodec<string, string>;

    /**
     * Router where the upload and download endpoints are registered.
     */
    httpRouter: IHttpRouterBase;

    /**
     * File storage adapter used to write uploads and read downloads.
     */
    adapter: IFileStorageAdapter;
};

/**
 * Registers HTTP upload and download endpoints for a file storage.
 *
 * Under the configured prefix it registers a `PUT` route at `/upload/:payload`
 * for uploads and a `GET` route at `/download/:payload` for downloads. Each
 * route decodes the payload with the configured codec, validates it against the
 * matching schema, and verifies the signature and its payload fields. The
 * upload route writes the request stream to the adapter. The download route
 * reads the file stream and returns it with the payload content type and
 * disposition. A `GET` route at `/public/:key` serves a file by its encoded key
 * without signature verification.
 *
 * @param settings - Configuration providing the router, storage adapter, signer, codec, and prefix
 * @throws {HttpError} When the signature is invalid, does not match the payload, or the file is not found
 */
export function fileStorageEndpoints(settings: FileStorageEndpointsSettings): void {
    const { prefix, httpRouter, adapter, signer, codec } = settings;
    const uploadParamsSchema = createUploadParamsSchema(codec);
    const downloadParamsSchema = createDownloadParamsSchema(codec);
    const publicParamsSchema = createPublicParamsSchema(codec);

    httpRouter.group(prefix, () => {
        httpRouter.endpoint({
            method: "PUT",
            url: "/upload/:payload",
            handler: async ({ req }) => {
                const { "content-length": fileSize } = req.headers(uploadHeadersSchema);

                const {
                    payload: { key, signature, contentType, expirationInSeconds },
                } = req.params(uploadParamsSchema);

                const verifiedPayload =
                    await signer.verify<
                        Omit<v.InferOutput<typeof uploadPayloadSchema>, "signature">
                    >(signature);
                if (
                    verifiedPayload === null ||
                    verifiedPayload.key !== key ||
                    verifiedPayload.expirationInSeconds !== expirationInSeconds ||
                    verifiedPayload.contentType !== contentType
                ) {
                    throw HttpError.create({
                        status: "403",
                        message: "Invalid signature",
                    });
                }

                await adapter.putStream(key, {
                    contentType: contentType ?? "application/octet-stream",
                    contentDisposition: null,
                    contentEncoding: null,
                    cacheControl: null,
                    contentLanguage: null,
                    fileSizeInBytes: fileSize?.toBytes() ?? null,
                    data: req.readableStream as FileAdapterStream,
                });

                return HttpRes.create().setStatus(200);
            },
        });

        httpRouter.endpoint({
            method: "GET",
            url: "/download/:payload",
            handler: async ({ req }) => {
                const {
                    payload: {
                        key,
                        contentType,
                        contentDisposition,
                        expirationInSeconds,
                        signature,
                    },
                } = req.params(downloadParamsSchema);

                const verifiedPayload =
                    await signer.verify<
                        Omit<v.InferOutput<typeof downloadPayloadSchema>, "signature">
                    >(signature);
                if (
                    verifiedPayload === null ||
                    verifiedPayload.key !== key ||
                    verifiedPayload.expirationInSeconds !== expirationInSeconds ||
                    verifiedPayload.contentType !== contentType ||
                    verifiedPayload.contentDisposition !== contentDisposition
                ) {
                    throw HttpError.create({
                        status: "403",
                        message: "Invalid signature",
                    });
                }

                const stream = await adapter.getStream(key);
                if (stream === null) {
                    throw HttpError.create({
                        status: "404",
                        message: "File not found",
                    });
                }

                let res = HttpRes.create();
                if (contentType !== null) {
                    res = res.setContentType(contentType);
                }
                if (contentDisposition !== null) {
                    res = res.setContentDisposition(contentDisposition);
                }
                return res.setBody(stream);
            },
        });

        httpRouter.endpoint({
            method: "GET",
            url: "/public/:key",
            handler: async ({ req }) => {
                const { key } = req.params(publicParamsSchema);

                const stream = await adapter.getStream(key);
                if (stream === null) {
                    throw HttpError.create({
                        status: "404",
                        message: "File not found",
                    });
                }

                return HttpRes.create().setBody(stream);
            },
        });
    });
}
