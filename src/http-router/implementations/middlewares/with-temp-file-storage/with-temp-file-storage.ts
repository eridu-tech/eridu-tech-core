/**
 * @module HttpRouter
 */

import {
    isMultipartRequest,
    MultipartParseError,
} from "@remix-run/multipart-parser/future";
import { v4 } from "uuid";

import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";
import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { MultipartParsingError } from "@/http-router/contracts/temp-file-storage-adapter.errors.js";
import { collectMultipartFields } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";
import { ParsedMultipartRequest } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-request.js";
import { resolveInvocable } from "@/utilities/_module-exports.js";

import type { IFileSize } from "@/file-size/contracts/_module-exports.js";
import type {
    ITempFileStorageAdapter,
    WinterTcMiddleware,
} from "@/http-router/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Limits applied to a `multipart/form-data` request. The defaults match
 * `parseMultipartRequest` from `@remix-run/multipart-parser`.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export type MultipartParserSettings = {
    /**
     * Maximum allowed size of a single part header.
     *
     * @default
     * ```ts
     * import { FileSize } from "eridu-tech/file-size";
     *
     * FileSize.fromKiloBytes(8)
     * ```
     */
    maxHeaderSize?: IFileSize;

    /**
     * Maximum allowed size of a single part.
     *
     * @default
     * ```ts
     * import { FileSize } from "eridu-tech/file-size";
     *
     * FileSize.fromMegaBytes(2)
     * ```
     */
    maxFileSize?: IFileSize;

    /**
     * Maximum allowed number of parts in the request.
     *
     * @default 1000
     */
    maxParts?: number;

    /**
     * Maximum allowed size of all part content combined, derived from
     * `maxFileSize`.
     *
     * @default
     * ```ts
     * import { FileSize } from "eridu-tech/file-size";
     *
     * FileSize.fromFileSize(maxFileSize).multiply(20).addMegaBytes(1)
     * ```
     */
    maxTotalSize?: IFileSize;
};

/**
 * Settings for {@link withTempFileStorage}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export type WithTempFileStorageSettings = {
    /**
     * Storage used to persist uploaded file parts.
     */
    adapter: ITempFileStorageAdapter;

    /**
     * Limits and behavior passed to the multipart parser, such as
     * `maxFileSize`, `maxParts`, and `maxTotalSize`.
     */
    multipartSettings?: MultipartParserSettings;

    /**
     * Creates unique ids for stored files and for parts without a field name.
     * Accepts a function or an invocable object. Defaults to UUID v4.
     */
    createFileId?: Invocable<[], string>;
};

/**
 * @internal
 */
const MAX_TOTAL_SIZE_ALLOWANCE = 20;

/**
 * Middleware that parses `multipart/form-data` requests before they reach
 * the next handler.
 *
 * File parts are written to the configured {@link ITempFileStorageAdapter}.
 * The request passed to `next` has a `formData()` method that returns the
 * already-parsed fields, so the body is not read again. Non-multipart
 * requests are passed through unchanged.
 *
 * @param settings - Storage adapter and optional parser/id settings.
 * @returns A middleware that exposes parsed multipart fields through
 *   `request.formData()`.
 * @throws {MultipartParsingError} When the multipart body can't be parsed. The
 *   original parser error is available on the error's `cause`.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export function withTempFileStorage(
    settings: WithTempFileStorageSettings,
): WinterTcMiddleware {
    const {
        adapter,
        createFileId = () => v4(),
        multipartSettings: {
            maxHeaderSize = FileSize.fromKiloBytes(8),
            maxFileSize = FileSize.fromMegaBytes(2),
            maxParts = 1000,
            maxTotalSize = FileSize.fromFileSize(maxFileSize)
                .multiply(MAX_TOTAL_SIZE_ALLOWANCE)
                .addMegaBytes(1),
        } = {},
    } = settings;
    const resolvedCreateFileId = resolveInvocable(createFileId);

    return async (request, next) => {
        try {
            if (!isMultipartRequest(request)) {
                return await next(request);
            }
            const multipartFields = await collectMultipartFields({
                request,
                adapter,
                createFileId: resolvedCreateFileId,
                multipartSettings: {
                    maxHeaderSize: maxHeaderSize[TO_BYTES](),
                    maxFileSize: maxFileSize[TO_BYTES](),
                    maxParts,
                    maxTotalSize: maxTotalSize[TO_BYTES](),
                },
            });
            return await next(
                new ParsedMultipartRequest(request, multipartFields),
            );
        } catch (error: unknown) {
            if (error instanceof MultipartParseError) {
                throw MultipartParsingError.create(error);
            }
            throw error;
        }
    };
}
