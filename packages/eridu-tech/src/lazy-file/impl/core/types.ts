import type { BlobPart } from "node:buffer";

/**
 *
 *
 */
export type LazyFileContent = {
    stream: AsyncIterable<Uint8Array<ArrayBuffer>>;
    byteLength: number;
};

/**
 *
 *
 */
export type LazyableFileContent = Array<BlobPart> | LazyFileContent;
