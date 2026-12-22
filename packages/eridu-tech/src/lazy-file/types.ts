/**
 * @module LazyFile
 */

import type { BlobPart } from "node:buffer";

/**
 * IMPORT_PATH: `"eridu-tech/lazy-file"`
 * @group Derivables
 */
export type LazyFileContent = {
    stream: AsyncIterable<Uint8Array<ArrayBuffer>>;
    byteLength: number;
};

/**
 * IMPORT_PATH: `"eridu-tech/lazy-file"`
 * @group Derivables
 */
export type LazyableFileContent = Array<BlobPart> | LazyFileContent;
