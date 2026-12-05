/**
 * @module FileStorage
 */

import { FileSerdeTransformer } from "@/file-storage/implementations/derivables/file-storage/file-serde-transformer.js";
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
    IFile,
    IFileStorage,
    ISignedFileStorageAdapter,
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
            {
                getPublicUrl: (key) => adapter.getPublicUrl(key),
                getSignedDownloadUrl: (key, downloadSettings) =>
                    adapter.getSignedDownloadUrl(key, downloadSettings),
                getSignedUploadUrl: (key, uploadSettings) =>
                    adapter.getSignedUploadUrl(key, uploadSettings),
                exists: (key) => adapter.exists(key),
                getStream: (key) => adapter.getStream(key),
                getBytes: (key) => adapter.getBytes(key),
                getMetaData: (key) => adapter.getMetaData(key),
                put: (key, content) => adapter.put(key, content),
                putStream: (key, stream) => adapter.putStream(key, stream),
                copy: (source, destination) =>
                    adapter.copy(source, destination),
                move: (source, destination) =>
                    adapter.move(source, destination),
                removeMany: (keys) => adapter.removeMany(keys),
                removeByPrefix: (prefix) => adapter.removeByPrefix(prefix),
            },
            handleUnexpectedFileStorageAdapterError(),
        );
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
            adapter: this.#adapter,
            serializationId: this.#serializationId,
        });
        for (const serde of resolveOneOrMore(this.#serde)) {
            serde.registerCustom(transformer, CORE);
        }
    }

    create(key: string): IFile {
        return new File({
            defaultCacheControl: this.#defaultCacheControl,
            defaultContentDisposition: this.#defaultContentDisposition,
            defaultContentEncoding: this.#defaultContentEncoding,
            defaultContentLanguage: this.#defaultContentLanguage,
            adapter: this.#adapter,
            key,
            originalKey: key,
            serializationId: this.#serializationId,
        });
    }

    async clear(): Promise<void> {
        await this.#adapter.removeByPrefix("");
    }

    async removeMany(files: Array<IFile>): Promise<void> {
        const keys = files.map((file) => {
            return file.key;
        });
        await this.#adapter.removeMany(keys);
    }

    async saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void> {
        const resolvedHttpFiles = resolveOneOrMore(httpFiles);

        const promises = resolvedHttpFiles.map(async (httpFile) => {
            await this.create(httpFile.name).putStream({
                data: httpFile,
                contentType: httpFile.contentType,
                fileSize: httpFile.fileSize,
            });
        });
        await Promise.all(promises);
    }
}
