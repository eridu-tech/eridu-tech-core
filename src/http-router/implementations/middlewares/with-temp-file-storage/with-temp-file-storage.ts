/**
 * @module HttpRouter
 */

import { parseMultipartRequest } from "@remix-run/multipart-parser/future";
import { v4 } from "uuid";

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    MultipartParserOptions,
    MultipartPart,
} from "@remix-run/multipart-parser/future";

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";
import type { WinterTcMiddleware } from "@/http-router/contracts/_module-exports.js";
import type { Invocable, InvocableFn } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export type ITempFileStorageAdapter = {
    write(fileName: string, stream: FileAdapterStream): Promise<void>;
    read(filename: string): FileAdapterStream;
};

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
 * @internal
 */
type StoredFileSettings = {
    adapter: ITempFileStorageAdapter;
    createFileId: InvocableFn<[], string>;
};

/**
 * @internal
 */
class MultipartFile {
    private readonly adapter: ITempFileStorageAdapter;
    private readonly createFileId: InvocableFn<[], string>;

    constructor(
        private readonly part: Pick<
            MultipartPart,
            "filename" | "name" | "mediaType" | "body"
        >,
        settings: StoredFileSettings,
    ) {
        const { adapter, createFileId } = settings;
        this.adapter = adapter;
        this.createFileId = createFileId;
    }

    get filename(): string | null {
        return this.part.filename ?? null;
    }

    get name(): string | null {
        return this.part.name ?? null;
    }

    get mediaType(): string | null {
        return this.part.mediaType ?? null;
    }

    get fileId(): string {
        return [this.createFileId(), this.name ?? "", this.filename ?? ""].join(
            "_",
        );
    }

    write(): Promise<void> {
        return this.adapter.write(this.fileId, this.part.body);
    }

    read(): FileAdapterStream {
        return this.adapter.read(this.fileId);
    }
}

/**
 * @internal
 */
type MultipartFields = Partial<Record<string, MultipartFile | string>>;

/**
 * @internal
 */
type CollectMultipartFieldsSettings = {
    request: Request;
    adapter: ITempFileStorageAdapter;
    createFileId: InvocableFn<[], string>;
    multipartSettings?: MultipartParserOptions;
};

/**
 * @internal
 */
async function collectMultipartFields(
    settings: CollectMultipartFieldsSettings,
): Promise<MultipartFields> {
    const { request, adapter, multipartSettings, createFileId } = settings;
    const fields: MultipartFields = {};

    for await (const part of parseMultipartRequest(
        request,
        multipartSettings,
    )) {
        const { name, isFile } = part;

        if (name === undefined) {
            continue;
        }

        if (isFile) {
            fields[name] = new MultipartFile(part, {
                adapter,
                createFileId,
            });
            continue;
        }

        fields[name] = await part.text();
    }

    return fields;
}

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
