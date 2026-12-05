/**
 * @module FileStorage
 */

import { FileSerdeTransformer } from "@/file-storage/implementations/derivables/file-storage/file-serde-transformer.js";
import { FileStorageBase } from "@/file-storage/implementations/derivables/file-storage/file-storage-base.js";
import { File } from "@/file-storage/implementations/derivables/file-storage/file.js";
import { handleUnexpectedFileStorageAdapterError } from "@/file-storage/implementations/derivables/file-storage/handle-unexpected-file-storage-adapter-error.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { NoOpSerde } from "@/serde/implementations/no-op-serde/_module-exports.js";
import {
    CORE,
    resolveOneOrMore,
    resolveSerializationId,
} from "@/utilities/_module-exports.js";

import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFile,
    IFileStorage,
    IFileStorageBase,
    ISignedFileStorageAdapter,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/_module-exports.js";
import type { IHttpFile } from "@/http-router/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { IInitizable, OneOrMore } from "@/utilities/_module-exports.js";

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
export type FileStorageSettings = FileStorageSettingsBase & {
    /**
     * The underlying storage adapter that handles the actual file operations.
     */
    adapter: ISignedFileStorageAdapter;
};

/**
 * `FileStorage` class can be derived from any {@link ISignedFileStorageAdapter | `ISignedFileStorageAdapter`}.
 *
 * Unexpected errors thrown by the adapter are converted into the matching `UnableTo*FileError`
 * with the original error preserved as `cause`, so `IFile` and `IFileStorage` methods only reject with file storage errors.
 *
 * Note the {@link IFile | `IFile`} instances created by the `FileStorage` class are serializable and deserializable,
 * allowing them to be seamlessly transferred across different servers, processes, and databases.
 * This can be done directly using {@link ISerdeRegister | `ISerderRegister`} or indirectly through components that rely on {@link ISerdeRegister | `ISerderRegister`} internally.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export class FileStorage implements IFileStorage, IInitizable {
    readonly #adapter: ISignedFileStorageAdapter;
    readonly #serde: OneOrMore<ISerdeRegister>;
    readonly #serializationId: string;
    readonly #defaultContentDisposition: string | null;
    readonly #defaultContentEncoding: string | null;
    readonly #defaultCacheControl: string | null;
    readonly #defaultContentLanguage: string | null;
    readonly #fileStorageBase: IFileStorageBase;

    constructor(settings: FileStorageSettings) {
        const {
            adapter,
            serde = new NoOpSerde(),
            serializationId,
            defaultCacheControl = null,
            defaultContentDisposition = "inline",
            defaultContentEncoding = null,
            defaultContentLanguage = null,
        } = settings;

        this.#defaultContentDisposition = defaultContentDisposition;
        this.#defaultContentEncoding = defaultContentEncoding;
        this.#defaultCacheControl = defaultCacheControl;
        this.#defaultContentLanguage = defaultContentLanguage;
        this.#adapter = withPlugin(
            adapter,
            handleUnexpectedFileStorageAdapterError(),
        );
        this.#fileStorageBase = new FileStorageBase({
            adapter: this.#adapter,
            defaultContentDisposition,
            defaultContentEncoding,
            defaultCacheControl,
            defaultContentLanguage,
        });
        this.#serde = serde;
        this.#serializationId = resolveSerializationId(
            serializationId,
            adapter,
        );
    }

    init(): void {
        const transformer = new FileSerdeTransformer({
            defaultCacheControl: this.#defaultCacheControl,
            defaultContentDisposition: this.#defaultContentDisposition,
            defaultContentEncoding: this.#defaultContentEncoding,
            defaultContentLanguage: this.#defaultContentLanguage,
            fileStorageBase: this.#fileStorageBase,
            serializationId: this.#serializationId,
        });
        for (const serde of resolveOneOrMore(this.#serde)) {
            serde.registerCustom(transformer, CORE);
        }
    }

    getText(key: string): Promise<string | null> {
        return this.#fileStorageBase.getText(key);
    }

    getTextOrFail(key: string): Promise<string> {
        return this.#fileStorageBase.getTextOrFail(key);
    }

    getBytes(key: string): Promise<Uint8Array | null> {
        return this.#fileStorageBase.getBytes(key);
    }

    getBytesOrFail(key: string): Promise<Uint8Array> {
        return this.#fileStorageBase.getBytesOrFail(key);
    }

    getArrayBuffer(key: string): Promise<ArrayBuffer | null> {
        return this.#fileStorageBase.getArrayBuffer(key);
    }

    getArrayBufferOrFail(key: string): Promise<ArrayBuffer> {
        return this.#fileStorageBase.getArrayBufferOrFail(key);
    }

    getReadableStream(key: string): Promise<ReadableStream<Uint8Array> | null> {
        return this.#fileStorageBase.getReadableStream(key);
    }

    getReadableStreamOrFail(key: string): Promise<ReadableStream<Uint8Array>> {
        return this.#fileStorageBase.getReadableStreamOrFail(key);
    }

    getMetadata(key: string): Promise<FileMetadata | null> {
        return this.#fileStorageBase.getMetadata(key);
    }

    getMetadataOrFail(key: string): Promise<FileMetadata> {
        return this.#fileStorageBase.getMetadataOrFail(key);
    }

    exists(key: string): Promise<boolean> {
        return this.#fileStorageBase.exists(key);
    }

    missing(key: string): Promise<boolean> {
        return this.#fileStorageBase.missing(key);
    }

    getPublicUrl(key: string): Promise<string> {
        return this.#fileStorageBase.getPublicUrl(key);
    }

    getSignedDownloadUrl(
        key: string,
        setting?: FileDownloadUrlSettings,
    ): Promise<string> {
        return this.#fileStorageBase.getSignedDownloadUrl(key, setting);
    }

    put(key: string, content: WritableFileContent): Promise<void> {
        return this.#fileStorageBase.put(key, content);
    }

    putStream(key: string, stream: WritableFileStream): Promise<void> {
        return this.#fileStorageBase.putStream(key, stream);
    }

    copy(source: string, destination: string): Promise<boolean> {
        return this.#fileStorageBase.copy(source, destination);
    }

    copyOrFail(source: string, destination: string): Promise<void> {
        return this.#fileStorageBase.copyOrFail(source, destination);
    }

    move(source: string, destination: string): Promise<boolean> {
        return this.#fileStorageBase.move(source, destination);
    }

    moveOrFail(source: string, destination: string): Promise<void> {
        return this.#fileStorageBase.moveOrFail(source, destination);
    }

    getSignedUploadUrl(
        key: string,
        setting?: FileUploadUrlSettings,
    ): Promise<string> {
        return this.#fileStorageBase.getSignedUploadUrl(key, setting);
    }

    saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void> {
        return this.#fileStorageBase.saveHttpFiles(httpFiles);
    }

    clear(): Promise<void> {
        return this.#fileStorageBase.clear();
    }

    removeMany(files: OneOrMore<string>): Promise<void> {
        return this.#fileStorageBase.removeMany(files);
    }

    create(key: string): IFile {
        return new File({
            defaultCacheControl: this.#defaultCacheControl,
            defaultContentDisposition: this.#defaultContentDisposition,
            defaultContentEncoding: this.#defaultContentEncoding,
            defaultContentLanguage: this.#defaultContentLanguage,
            fileStorage: this.#fileStorageBase,
            key,
            serializationId: this.#serializationId,
        });
    }
}
