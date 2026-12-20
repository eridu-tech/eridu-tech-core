/**
 * @module FileStorage
 */

import type {
    IFile,
    FileMetadata,
    WritableFileStream,
    FileDownloadUrlSettings,
    WritableFileContent,
    FileUploadUrlSettings,
    IFileStorageBase,
} from "@/file-storage/contracts/_module-exports.js";
import type { InternalSerdeIdentifiable } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type FileSettings = {
    key: string;
    serializationId?: string;
    fileStorage: IFileStorageBase;
    defaultContentDisposition: string | null;
    defaultContentEncoding: string | null;
    defaultCacheControl: string | null;
    defaultContentLanguage: string | null;
};

/**
 * @internal
 */
export type ISerializedFile = {
    version: "1";
    key: string;
};

/**
 * @internal
 */
export const FILE_CLASS_TAG = Symbol("Class:File");

/**
 * @internal
 */
export class File implements IFile, InternalSerdeIdentifiable {
    /**
     * @internal
     */
    static internalSerialize(deserializedValue: IFile): ISerializedFile {
        return {
            version: "1",
            key: deserializedValue.key,
        };
    }

    readonly #internalKey: string;
    readonly #serializationId: string;
    readonly #fileStorage: IFileStorageBase;

    constructor(settings: FileSettings) {
        const { key, fileStorage, serializationId } = settings;

        this.#internalKey = key;
        this.#serializationId = serializationId ?? "";
        this.#fileStorage = fileStorage;
    }

    /**
     * @internal
     */
    internalClassTag(): symbol {
        return FILE_CLASS_TAG;
    }

    /**
     * @internal
     */
    internalSerializationId(): string {
        return this.#serializationId;
    }

    async getText(): Promise<string | null> {
        return this.#fileStorage.getText(this.#internalKey);
    }

    async getTextOrFail(): Promise<string> {
        return this.#fileStorage.getTextOrFail(this.#internalKey);
    }

    async getBytes(): Promise<Uint8Array | null> {
        return this.#fileStorage.getBytes(this.#internalKey);
    }

    async getBytesOrFail(): Promise<Uint8Array> {
        return this.#fileStorage.getBytesOrFail(this.#internalKey);
    }

    async getArrayBuffer(): Promise<ArrayBuffer | null> {
        return this.#fileStorage.getArrayBuffer(this.#internalKey);
    }

    async getArrayBufferOrFail(): Promise<ArrayBuffer> {
        return this.#fileStorage.getArrayBufferOrFail(this.#internalKey);
    }

    async getReadableStream(): Promise<ReadableStream<Uint8Array> | null> {
        return this.#fileStorage.getReadableStream(this.#internalKey);
    }

    async getReadableStreamOrFail(): Promise<ReadableStream<Uint8Array>> {
        return this.#fileStorage.getReadableStreamOrFail(this.#internalKey);
    }

    async getMetadata(): Promise<FileMetadata | null> {
        return this.#fileStorage.getMetadata(this.#internalKey);
    }

    async getMetadataOrFail(): Promise<FileMetadata> {
        return this.#fileStorage.getMetadataOrFail(this.#internalKey);
    }

    async exists(): Promise<boolean> {
        return this.#fileStorage.exists(this.#internalKey);
    }

    async missing(): Promise<boolean> {
        return this.#fileStorage.missing(this.#internalKey);
    }

    async put(content: WritableFileContent): Promise<void> {
        return this.#fileStorage.put(this.#internalKey, content);
    }

    async putStream(stream: WritableFileStream): Promise<void> {
        return this.#fileStorage.putStream(this.#internalKey, stream);
    }

    async remove(): Promise<void> {
        return this.#fileStorage.removeMany(this.#internalKey);
    }

    async copy(destination: string): Promise<boolean> {
        return this.#fileStorage.copy(this.#internalKey, destination);
    }

    async copyOrFail(destination: string): Promise<void> {
        return this.#fileStorage.copyOrFail(this.#internalKey, destination);
    }

    async move(destination: string): Promise<boolean> {
        return this.#fileStorage.move(this.#internalKey, destination);
    }

    async moveOrFail(destination: string): Promise<void> {
        return this.#fileStorage.moveOrFail(this.#internalKey, destination);
    }

    async getPublicUrl(): Promise<string> {
        return this.#fileStorage.getPublicUrl(this.#internalKey);
    }

    async getSignedUploadUrl(options?: FileUploadUrlSettings): Promise<string> {
        return this.#fileStorage.getSignedUploadUrl(this.#internalKey, options);
    }

    async getSignedDownloadUrl(
        options?: FileDownloadUrlSettings,
    ): Promise<string> {
        return this.#fileStorage.getSignedDownloadUrl(
            this.#internalKey,
            options,
        );
    }

    get key(): string {
        return this.#internalKey;
    }
}
