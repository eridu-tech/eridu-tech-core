/**
 * @module FileStorage
 */

import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";
import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { KeyNotFoundFileError } from "@/file-storage/contracts/_module-exports.js";
import { resolveFileContent } from "@/file-storage/implementations/derivables/file-storage/resolve-file-content.js";
import { ResolveFileStream } from "@/file-storage/implementations/derivables/file-storage/resolve-file-stream.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { resolveOneOrMore } from "@/utilities/_module-exports.js";

import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFileStorageBase,
    ISignedFileStorageAdapter,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/_module-exports.js";
import type { IHttpFile } from "@/http-router/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageSettingsBase = {
    /**
     * Optional prefix used to scope the serde transformer name for this file storage instance.
     * This keeps multiple adapters with the same constructor name distinct.
     *
     * @default
     * ```ts
     * getConstructorName(adapter)
     * ```
     */
    serializationId?: string;

    /**
     * Note this setting is only used by cloud object storage services like aws s3, azure, or google cloud storage.
     *
     * @default "inline"
     */
    defaultContentDisposition?: string | null;

    /**
     * Note this setting is only used by cloud object storage services like aws s3, azure, or google cloud storage.
     *
     * @default null
     */
    defaultContentEncoding?: string | null;

    /**
     * Note this setting is only used by cloud object storage services like aws s3, azure, or google cloud storage.
     *
     * @default ""
     */
    defaultCacheControl?: string | null;

    /**
     * Note this setting is only used by cloud object storage services like aws s3, azure, or google cloud storage.
     *
     * @default null
     */
    defaultContentLanguage?: string | null;

    /**
     * You can pass an {@link ISerdeRegister | `ISerderRegister`} instance to the {@link FileStorage | `FileStorage`} to register the file's serialization and deserialization logic for the provided adapter.
     * @default
     * ```ts
     * import { NoOpSerde } from "eridu-tech/serde/no-op-serde";
     *
     * new NoOpSerde()
     * ```
     */
    serde?: OneOrMore<ISerdeRegister>;
};

/**
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageSettings = {
    adapter: ISignedFileStorageAdapter;
    defaultContentDisposition: string | null;
    defaultContentEncoding: string | null;
    defaultCacheControl: string | null;
    defaultContentLanguage: string | null;
};

/**
 * @iternal
 */
export class FileStorageBase implements IFileStorageBase {
    static readonly #DEFAULT_CONTENT_TYPE = "application/octet-stream";
    readonly #adapter: ISignedFileStorageAdapter;
    readonly #defaultContentDisposition: string | null;
    readonly #defaultContentEncoding: string | null;
    readonly #defaultCacheControl: string | null;
    readonly #defaultContentLanguage: string | null;

    constructor(settings: FileStorageSettings) {
        const {
            adapter,
            defaultCacheControl,
            defaultContentDisposition,
            defaultContentEncoding,
            defaultContentLanguage,
        } = settings;

        this.#defaultContentDisposition = defaultContentDisposition;
        this.#defaultContentEncoding = defaultContentEncoding;
        this.#defaultCacheControl = defaultCacheControl;
        this.#defaultContentLanguage = defaultContentLanguage;
        this.#adapter = adapter;
    }

    async getText(key: string): Promise<string | null> {
        const bytes = await this.getBytes(key);
        if (bytes === null) {
            return null;
        }
        return new TextDecoder().decode(bytes);
    }

    async getTextOrFail(key: string): Promise<string> {
        const text = await this.getText(key);
        if (text === null) {
            throw KeyNotFoundFileError.create(key);
        }
        return text;
    }

    async getBytes(key: string): Promise<Uint8Array | null> {
        return await this.#adapter.getBytes(key);
    }

    async getBytesOrFail(key: string): Promise<Uint8Array> {
        const bytes = await this.getBytes(key);
        if (bytes === null) {
            throw KeyNotFoundFileError.create(key);
        }
        return bytes;
    }

    async getArrayBuffer(key: string): Promise<ArrayBuffer | null> {
        const bytes = await this.getBytes(key);
        if (bytes === null) {
            return null;
        }
        return new Uint8Array(bytes).buffer;
    }

    async getArrayBufferOrFail(key: string): Promise<ArrayBuffer> {
        const arrayBuffer = await this.getArrayBuffer(key);
        if (arrayBuffer === null) {
            throw KeyNotFoundFileError.create(key);
        }
        return arrayBuffer;
    }

    async getReadableStream(
        key: string,
    ): Promise<ReadableStream<Uint8Array> | null> {
        const stream = await this.#adapter.getStream(key);
        if (stream === null) {
            return null;
        }
        return ReadableStream.from(stream);
    }

    async getReadableStreamOrFail(
        key: string,
    ): Promise<ReadableStream<Uint8Array>> {
        const stream = await this.getReadableStream(key);
        if (stream === null) {
            throw KeyNotFoundFileError.create(key);
        }
        return stream;
    }

    async getMetadata(key: string): Promise<FileMetadata | null> {
        const metadata = await this.#adapter.getMetaData(key);
        if (metadata === null) {
            return null;
        }
        return {
            contentType: metadata.contentType ?? "application/octet-stream",
            etag: metadata.etag,
            updatedAt: metadata.updatedAt,
            fileSize: FileSize.fromBytes(metadata.fileSizeInBytes),
        };
    }

    async getMetadataOrFail(key: string): Promise<FileMetadata> {
        const metadata = await this.getMetadata(key);
        if (metadata === null) {
            throw KeyNotFoundFileError.create(key);
        }
        return metadata;
    }

    async exists(key: string): Promise<boolean> {
        return await this.#adapter.exists(key);
    }

    async missing(key: string): Promise<boolean> {
        return !(await this.exists(key));
    }

    async put(key: string, content: WritableFileContent): Promise<void> {
        const { data, contentType = FileStorageBase.#DEFAULT_CONTENT_TYPE } =
            content;
        const resolvedData = resolveFileContent(data);
        await this.#adapter.put(key, {
            data: resolvedData,
            contentType,
            contentDisposition: this.#defaultContentDisposition,
            contentEncoding: this.#defaultContentEncoding,
            cacheControl: this.#defaultCacheControl,
            contentLanguage: this.#defaultContentLanguage,
            fileSizeInBytes: resolvedData.length,
        });
    }

    async putStream(key: string, stream: WritableFileStream): Promise<void> {
        const {
            data,
            fileSize = null,
            contentType = FileStorageBase.#DEFAULT_CONTENT_TYPE,
        } = stream;
        await this.#adapter.putStream(key, {
            data: new ResolveFileStream(data),
            fileSizeInBytes: fileSize?.[TO_BYTES]() ?? null,
            contentType,
            contentDisposition: this.#defaultContentDisposition,
            contentEncoding: this.#defaultContentEncoding,
            cacheControl: this.#defaultCacheControl,
            contentLanguage: this.#defaultContentLanguage,
        });
    }

    async remove(key: string): Promise<void> {
        await this.#adapter.removeMany([key]);
    }

    async copy(source: string, destination: string): Promise<boolean> {
        return await this.#adapter.copy(source, destination);
    }

    async copyOrFail(source: string, destination: string): Promise<void> {
        const hasCopied = await this.copy(source, destination);
        if (!hasCopied) {
            throw KeyNotFoundFileError.create(source);
        }
    }

    async move(source: string, destination: string): Promise<boolean> {
        return await this.#adapter.move(source, destination);
    }

    async moveOrFail(source: string, destination: string): Promise<void> {
        const hasCopied = await this.move(source, destination);
        if (!hasCopied) {
            throw KeyNotFoundFileError.create(source);
        }
    }

    async getPublicUrl(key: string): Promise<string> {
        return await this.#adapter.getPublicUrl(key);
    }

    async getSignedUploadUrl(
        key: string,
        settings: FileUploadUrlSettings = {},
    ): Promise<string> {
        const {
            ttl = TimeSpan.fromMinutes(10),
            contentType = FileStorageBase.#DEFAULT_CONTENT_TYPE,
        } = settings;
        return await this.#adapter.getSignedUploadUrl(key, {
            expirationInSeconds: TimeSpan.fromTimeSpan(ttl).toSeconds(),
            contentType,
        });
    }

    async getSignedDownloadUrl(
        key: string,
        settings: FileDownloadUrlSettings = {},
    ): Promise<string> {
        const {
            ttl: expiration = TimeSpan.fromMinutes(10),
            contentType = FileStorageBase.#DEFAULT_CONTENT_TYPE,
            contentDisposition = null,
        } = settings;
        return await this.#adapter.getSignedDownloadUrl(key, {
            expirationInSeconds: TimeSpan.fromTimeSpan(expiration).toSeconds(),
            contentType,
            contentDisposition,
        });
    }

    async clear(): Promise<void> {
        await this.#adapter.removeByPrefix("");
    }

    async removeMany(files: OneOrMore<string>): Promise<void> {
        await this.#adapter.removeMany(resolveOneOrMore(files));
    }

    async saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void> {
        const resolvedHttpFiles = resolveOneOrMore(httpFiles);
        const promises = resolvedHttpFiles.map(async (httpFile) => {
            await this.putStream(httpFile.name, {
                data: httpFile,
                contentType: httpFile.contentType,
                fileSize: httpFile.fileSize,
            });
        });
        await Promise.all(promises);
    }
}
