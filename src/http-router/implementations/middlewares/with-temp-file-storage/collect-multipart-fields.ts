/**
 * @module HttpRouter
 */

import { parseMultipartRequest } from "@remix-run/multipart-parser/future";

import type {
    MultipartParserOptions,
    MultipartPart,
} from "@remix-run/multipart-parser/future";

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";
import type { ITempFileStorageAdapter } from "@/http-router/implementations/middlewares/with-temp-file-storage/temp-file-storage-adapter.contract.js";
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
class MultipartFile implements IReadableMultipartFile {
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

    get mediaType(): string {
        return this.part.mediaType ?? "application/octet-stream";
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
export type CollectMultipartFieldsSettings = {
    request: Request;
    adapter: ITempFileStorageAdapter;
    createFileId: InvocableFn<[], string>;
    multipartSettings?: MultipartParserOptions;
};

/**
 * @internal
 */
type MultipartKeyValue = [
    name: string | undefined,
    value: string | MultipartFile,
];

/**
 * @internal
 */
export type IMultipartFields = Iterable<MultipartKeyValue> & {
    get(key: string): string | MultipartFile | null;
};

/**
 * @internal
 */
class MultipartFields implements IMultipartFields {
    constructor(
        private readonly multipartKeyValuePairs: Array<MultipartKeyValue>,
    ) {}

    *[Symbol.iterator](): Iterator<MultipartKeyValue> {
        yield* this.multipartKeyValuePairs;
    }

    get(key: string): string | MultipartFile | null {
        for (const [itemKey, value] of this.multipartKeyValuePairs) {
            if (itemKey === key) {
                return value;
            }
        }
        return null;
    }
}

/**
 * @internal
 */
export async function collectMultipartFields(
    settings: CollectMultipartFieldsSettings,
): Promise<IMultipartFields> {
    const { request, adapter, multipartSettings, createFileId } = settings;

    const multipartKeyValuePairs: Array<MultipartKeyValue> = [];
    for await (const part of parseMultipartRequest(
        request,
        multipartSettings,
    )) {
        const { name, isFile } = part;

        if (isFile) {
            const multipartFile = new MultipartFile(part, {
                adapter,
                createFileId,
            });
            await multipartFile.write();
            multipartKeyValuePairs.push([name, multipartFile]);
            continue;
        }

        multipartKeyValuePairs.push([name, await part.text()]);
    }

    return new MultipartFields(multipartKeyValuePairs);
}
