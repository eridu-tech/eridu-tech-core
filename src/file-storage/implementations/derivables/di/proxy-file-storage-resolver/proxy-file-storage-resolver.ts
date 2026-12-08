/**
 * @module FileStorage
 */

import { ProxyFileStorage } from "@/file-storage/implementations/derivables/di/proxy-file-storage-resolver/proxy-file-storage.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFile,
    IFileStorage,
    IFileStorageResolver,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyFileStorageResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/di"`
 * @group Derivables
 */
export type ProxyFileStorageResolverSettings<
    TAdapters extends string = string,
> = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<IFileStorageResolver<TAdapters>>;
};

/**
 * An {@link IFileStorageResolver} and {@link IFileStorage} that delegate to a
 * file storage resolver registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation.
 *
 * `use()` returns a lightweight {@link IFileStorage} whose files resolve the
 * container when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/di"`
 * @group Derivables
 */
export class ProxyFileStorageResolver<TAdapters extends string = string>
    implements IFileStorageResolver<TAdapters>, IFileStorage
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IFileStorageResolver<TAdapters>>;

    constructor(settings: ProxyFileStorageResolverSettings<TAdapters>) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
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

    use(adapterName?: TAdapters): IFileStorage {
        return new ProxyFileStorage(
            this.#container,
            this.#resolverToken,
            adapterName,
        );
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
