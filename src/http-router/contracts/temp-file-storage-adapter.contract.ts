/**
 * @module HttpRouter
 */

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Referenced by the JSDoc @link below.
import type { withTempFileStorage } from "@/http-router/implementations/middlewares/with-temp-file-storage/with-temp-file-storage.js";

/**
 * Content written to a temp file storage adapter.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type WritableTempFileAdapterContent = {
    /**
     * MIME type of the file, or `null` when unknown.
     */
    contentType: string | null;

    /**
     * Size of the file in bytes.
     */
    fileSizeInBytes: number;

    /**
     * The file's byte stream.
     */
    data: FileAdapterStream;
};

/**
 * Temporary storage contract used by {@link withTempFileStorage} to keep
 * uploaded file parts while a request is being handled.
 *
 * Implement it to use memory, disk, or any external storage.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type ITempFileStorageAdapter = {
    /**
     * Writes a file under `fileName`, consuming the content stream to the end.
     *
     * @param fileName - Storage key to write the file under.
     * @param stream - The file's content, size, and MIME type.
     * @returns A promise that resolves when the file is fully written.
     */
    putStream(
        fileName: string,
        stream: WritableTempFileAdapterContent,
    ): Promise<void>;

    /**
     * Opens a stored file for reading.
     *
     * @param filename - A key previously passed to `putStream`.
     * @returns The file's bytes, or `null` when no file exists under the key.
     */
    getStream(filename: string): Promise<FileAdapterStream | null>;

    /**
     * Removes every temp file stored by this adapter.
     *
     * Handlers only write temp files, so call `clear()` on an interval to remove
     * the ones that are no longer used, for example from the job scheduler of
     * your choice or a `setInterval` timer.
     *
     * Files removed by `clear()` can no longer be read: readers throw
     * `TempFileNotFoundHttpError`.
     *
     * @returns A promise that resolves when all files have been removed.
     */
    clear(): Promise<void>;
};
