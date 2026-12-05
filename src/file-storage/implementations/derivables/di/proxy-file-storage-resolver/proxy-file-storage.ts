/**
 * @module FileStorage
 */

import { ProxyFile } from "@/file-storage/implementations/derivables/di/proxy-file-storage-resolver/proxy-file.js";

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
import type { IHttpFile } from "@/http-router/contracts/http-file.contract.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyFileStorage<
    TAdapters extends string = string,
> implements IFileStorage {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IFileStorageResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<IFileStorageResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    #getFileStorage(): IFileStorage {
        const fileStorageResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        return fileStorageResolver.use(this.#adapterName);
    }

    create(key: string): IFile {
        return new ProxyFile(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
        );
    }

    getText(key: string): Promise<string | null> {
        return this.#getFileStorage().getText(key);
    }

    getTextOrFail(key: string): Promise<string> {
        return this.#getFileStorage().getTextOrFail(key);
    }

    getBytes(key: string): Promise<Uint8Array | null> {
        return this.#getFileStorage().getBytes(key);
    }

    getBytesOrFail(key: string): Promise<Uint8Array> {
        return this.#getFileStorage().getBytesOrFail(key);
    }

    getArrayBuffer(key: string): Promise<ArrayBuffer | null> {
        return this.#getFileStorage().getArrayBuffer(key);
    }

    getArrayBufferOrFail(key: string): Promise<ArrayBuffer> {
        return this.#getFileStorage().getArrayBufferOrFail(key);
    }

    getReadableStream(key: string): Promise<ReadableStream<Uint8Array> | null> {
        return this.#getFileStorage().getReadableStream(key);
    }

    getReadableStreamOrFail(key: string): Promise<ReadableStream<Uint8Array>> {
        return this.#getFileStorage().getReadableStreamOrFail(key);
    }

    getMetadata(key: string): Promise<FileMetadata | null> {
        return this.#getFileStorage().getMetadata(key);
    }

    getMetadataOrFail(key: string): Promise<FileMetadata> {
        return this.#getFileStorage().getMetadataOrFail(key);
    }

    exists(key: string): Promise<boolean> {
        return this.#getFileStorage().exists(key);
    }

    missing(key: string): Promise<boolean> {
        return this.#getFileStorage().missing(key);
    }

    getPublicUrl(key: string): Promise<string> {
        return this.#getFileStorage().getPublicUrl(key);
    }

    getSignedDownloadUrl(
        key: string,
        options?: FileDownloadUrlSettings,
    ): Promise<string> {
        return this.#getFileStorage().getSignedDownloadUrl(key, options);
    }

    put(key: string, content: WritableFileContent): Promise<void> {
        return this.#getFileStorage().put(key, content);
    }

    putStream(key: string, stream: WritableFileStream): Promise<void> {
        return this.#getFileStorage().putStream(key, stream);
    }

    copy(source: string, destination: string): Promise<boolean> {
        return this.#getFileStorage().copy(source, destination);
    }

    copyOrFail(source: string, destination: string): Promise<void> {
        return this.#getFileStorage().copyOrFail(source, destination);
    }

    move(source: string, destination: string): Promise<boolean> {
        return this.#getFileStorage().move(source, destination);
    }

    moveOrFail(source: string, destination: string): Promise<void> {
        return this.#getFileStorage().moveOrFail(source, destination);
    }

    getSignedUploadUrl(
        key: string,
        options?: FileUploadUrlSettings,
    ): Promise<string> {
        return this.#getFileStorage().getSignedUploadUrl(key, options);
    }

    async clear(): Promise<void> {
        return this.#getFileStorage().clear();
    }

    async removeMany(files: OneOrMore<string>): Promise<void> {
        return this.#getFileStorage().removeMany(files);
    }

    async saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void> {
        return this.#getFileStorage().saveHttpFiles(httpFiles);
    }
}
