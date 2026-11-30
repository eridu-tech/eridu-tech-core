/**
 * @module HttpRouter
 */

import { parseMultipartRequest } from "@remix-run/multipart-parser/future";

import { TempFileNotFoundError } from "@/http-router/contracts/temp-file-storage-adapter.errors.js";
import { CountedStream } from "@/http-router/implementations/middlewares/with-temp-file-storage/counted-stream.js";
import { LazyFile } from "@/lazy-file/_module-export.js";

import type {
    MultipartParserOptions,
    MultipartPart,
} from "@remix-run/multipart-parser/future";

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";
import type { ITempFileStorageAdapter } from "@/http-router/contracts/temp-file-storage-adapter.contract.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type StoredFileSettings = {
    adapter: ITempFileStorageAdapter;
    createFileId: InvocableFn<[], string>;
};

/**
 * @internal
 */
export type IReadableMultipartFile = {
    readonly filename: string | null;

    readonly name: string | null;

    readonly mediaType: string;

    readonly fileId: string;

    read(): FileAdapterStream;
};

/**
 * @internal
 */
export type CollectMultipartFieldsSettings = {
    request: Request;
    adapter: ITempFileStorageAdapter;
    createFileId: InvocableFn<[], string>;
    multipartSettings?: MultipartParserOptions;
};

/**
 * @internal
 */
export type MultipartKeyValue = [name: string, value: string | LazyFile];

/**
 * @internal
 */
async function createLazyFile(
    part: MultipartPart,
    createFileId: InvocableFn<[], string>,
    adapter: ITempFileStorageAdapter,
): Promise<LazyFile> {
    const id = createFileId();
    const filename = part.name ?? part.filename ?? id;
    const fileId = [id, part.name ?? "", part.filename ?? ""].join("_");
    const countedBody = new CountedStream(part);

    await adapter.putStream(fileId, {
        contentType: part.mediaType ?? null,
        fileSizeInBytes: Number(part.headers["content-length"] ?? 0),
        data: countedBody,
    });
    const stream = await adapter.getStream(fileId);
    if (stream === null) {
        throw TempFileNotFoundError.create(fileId);
    }

    return new LazyFile(
        {
            byteLength: countedBody.byteLength,
            stream: stream as AsyncIterable<Uint8Array<ArrayBuffer>>,
        },
        filename,
        {
            type: part.mediaType,
        },
    );
}

/**
 * @internal
 */
export async function collectMultipartFields(
    settings: CollectMultipartFieldsSettings,
): Promise<Array<MultipartKeyValue>> {
    const { request, adapter, multipartSettings, createFileId } = settings;

    const multipartKeyValuePairs: Array<MultipartKeyValue> = [];
    for await (const part of parseMultipartRequest(
        request,
        multipartSettings,
    )) {
        const { name = createFileId(), isFile } = part;

        if (isFile) {
            multipartKeyValuePairs.push([
                name,
                await createLazyFile(part, createFileId, adapter),
            ]);
            continue;
        }

        multipartKeyValuePairs.push([name, await part.text()]);
    }

    return multipartKeyValuePairs;
}
