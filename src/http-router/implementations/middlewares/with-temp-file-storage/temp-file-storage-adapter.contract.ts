/**
 * @module HttpRouter
 */

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";

/**
 * IMPORT_PATH: `"eridu-tech/http-router/middlewares"`
 * @group Implementations
 */
export type ITempFileStorageAdapter = {
    write(fileName: string, stream: FileAdapterStream): Promise<void>;
    read(filename: string): FileAdapterStream;
};
