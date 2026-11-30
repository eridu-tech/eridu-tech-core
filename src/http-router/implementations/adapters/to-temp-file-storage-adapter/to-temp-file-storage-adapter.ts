/**
 * @module HttpRouter
 */

import type {
    FileAdapterStream,
    IFileStorageAdapter,
} from "@/file-storage/contracts/file-storage-adapter.contract.js";
import type {
    ITempFileStorageAdapter,
    WritableTempFileAdapterContent,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Adapts an {@link IFileStorageAdapter} to the {@link ITempFileStorageAdapter}
 * contract used by `withTempFileStorage`.
 *
 * Uploaded file parts are written to the underlying storage, with the content
 * type defaulting to `application/octet-stream` when unknown.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/to-temp-file-storage-adapter"`
 * @group Adapters
 */
export class ToTempFileStorageAdapter implements ITempFileStorageAdapter {
    readonly #adapter: IFileStorageAdapter;

    constructor(adapter: IFileStorageAdapter) {
        this.#adapter = adapter;
    }

    async putStream(
        fileName: string,
        stream: WritableTempFileAdapterContent,
    ): Promise<void> {
        await this.#adapter.putStream(fileName, {
            data: stream.data,
            contentType: stream.contentType ?? "application/octet-stream",
            fileSizeInBytes: stream.fileSizeInBytes,
            contentLanguage: null,
            contentEncoding: null,
            contentDisposition: null,
            cacheControl: null,
        });
    }

    async getStream(filename: string): Promise<FileAdapterStream | null> {
        return await this.#adapter.getStream(filename);
    }

    /**
     * Removes every file from the underlying storage.
     *
     * @returns A promise that resolves when the storage has been cleared.
     */
    async clear(): Promise<void> {
        await this.#adapter.removeByPrefix("");
    }
}
