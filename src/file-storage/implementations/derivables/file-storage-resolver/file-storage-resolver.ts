/**
 * @module FileStorage
 */

import { FileStorage } from "@/file-storage/implementations/derivables/file-storage/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFile,
    IFileStorage,
    ISignedFileStorageAdapter,
    IFileStorageResolver,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/_module-exports.js";
import type { FileStorageSettingsBase } from "@/file-storage/implementations/derivables/file-storage/_module.js";
import type { IInitizable, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Configuration for `FileStorageResolver`.
 * Provide named adapters and optionally select a default.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, ISignedFileStorageAdapter>
>;

/**
 * Configuration for `FileStorageResolver`.
 * Registers named file-storage adapters and optionally designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageResolverSettings<TAdapters extends string = string> =
    FileStorageSettingsBase & {
        /**
         * Named registry of file-storage adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
         */
        adapters: FileStorageAdapters<TAdapters>;

        /**
         * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
         */
        defaultAdapter?: NoInfer<TAdapters>;
    };

/**
 * Resolves named file-storage adapters to storage instances.
 * Call `init()` before selecting a storage adapter.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export class FileStorageResolver<TAdapters extends string = string>
    implements IFileStorageResolver<TAdapters>, IInitizable
{
    readonly #settings: FileStorageResolverSettings<TAdapters>;

    constructor(settings: FileStorageResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #storages = {} as Partial<Record<TAdapters, FileStorage>>;

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new FileStorage({
                ...rest,
                adapter,
                serializationId: adapterName,
            });
            factory.init();
            this.#storages[adapterName] = factory;
        }
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): IFileStorage {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                FileStorage.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const factory = this.#storages[adapterName];
        if (factory === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return factory;
    }

    getText(key: string): Promise<string | null> {
        return this.use().getText(key);
    }
    getTextOrFail(key: string): Promise<string> {
        return this.use().getTextOrFail(key);
    }
    getBytes(key: string): Promise<Uint8Array | null> {
        return this.use().getBytes(key);
    }
    getBytesOrFail(key: string): Promise<Uint8Array> {
        return this.use().getBytesOrFail(key);
    }
    getArrayBuffer(key: string): Promise<ArrayBuffer | null> {
        return this.use().getArrayBuffer(key);
    }
    getArrayBufferOrFail(key: string): Promise<ArrayBuffer> {
        return this.use().getArrayBufferOrFail(key);
    }
    getReadableStream(key: string): Promise<ReadableStream<Uint8Array> | null> {
        return this.use().getReadableStream(key);
    }
    getReadableStreamOrFail(key: string): Promise<ReadableStream<Uint8Array>> {
        return this.use().getReadableStreamOrFail(key);
    }
    getMetadata(key: string): Promise<FileMetadata | null> {
        return this.use().getMetadata(key);
    }
    getMetadataOrFail(key: string): Promise<FileMetadata> {
        return this.use().getMetadataOrFail(key);
    }
    exists(key: string): Promise<boolean> {
        return this.use().exists(key);
    }
    missing(key: string): Promise<boolean> {
        return this.use().missing(key);
    }
    getPublicUrl(key: string): Promise<string> {
        return this.use().getPublicUrl(key);
    }
    getSignedDownloadUrl(
        key: string,
        settings?: FileDownloadUrlSettings,
    ): Promise<string> {
        return this.use().getSignedDownloadUrl(key, settings);
    }
    put(key: string, content: WritableFileContent): Promise<void> {
        return this.use().put(key, content);
    }
    putStream(key: string, stream: WritableFileStream): Promise<void> {
        return this.use().putStream(key, stream);
    }
    copy(source: string, destination: string): Promise<boolean> {
        return this.use().copy(source, destination);
    }
    copyOrFail(source: string, destination: string): Promise<void> {
        return this.use().copyOrFail(source, destination);
    }
    move(source: string, destination: string): Promise<boolean> {
        return this.use().move(source, destination);
    }
    moveOrFail(source: string, destination: string): Promise<void> {
        return this.use().moveOrFail(source, destination);
    }
    getSignedUploadUrl(
        key: string,
        settings?: FileUploadUrlSettings,
    ): Promise<string> {
        return this.use().getSignedUploadUrl(key, settings);
    }
    create(key: string): IFile {
        return this.use().create(key);
    }
    clear(): Promise<void> {
        return this.use().clear();
    }
    removeMany(files: OneOrMore<string>): Promise<void> {
        return this.use().removeMany(files);
    }
}
