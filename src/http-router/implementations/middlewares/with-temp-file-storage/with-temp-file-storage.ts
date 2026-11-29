/**
 * @module HttpRouter
 */

import { v4 } from "uuid";

import { collectMultipartFields } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";
import { resolveInvocable } from "@/utilities/_module-exports.js";

import type { MultipartParserOptions } from "@remix-run/multipart-parser/future";

import type { WinterTcMiddleware } from "@/http-router/contracts/_module-exports.js";
import type { ITempFileStorageAdapter } from "@/http-router/implementations/middlewares/with-temp-file-storage/temp-file-storage-adapter.contract.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export type WithTempFileStorageSettings = {
    adapter: ITempFileStorageAdapter;
    multipartSettings?: MultipartParserOptions;
    createFileId?: Invocable<[], string>;
};

/**
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export function withTempFileStorage(
    settings: WithTempFileStorageSettings,
): WinterTcMiddleware {
    const { adapter, createFileId = () => v4(), multipartSettings } = settings;
    const resolvedCreateFileId = resolveInvocable(createFileId);

    return async (request, next) => {
        const multipartFields = await collectMultipartFields({
            request,
            adapter,
            createFileId: resolvedCreateFileId,
            multipartSettings,
        });
        return next(request);
    };
}
