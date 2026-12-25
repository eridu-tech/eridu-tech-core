import type { BlobPart } from "node:buffer";

/**
 * Deferred file content backed by a byte stream and its known size.
 */
export type LazyFileContent = {
    /**
     * Async iterable that yields the content as chunks of bytes.
     */
    stream: AsyncIterable<Uint8Array<ArrayBuffer>>;
    /**
     * Total size of the content in bytes.
     */
    byteLength: number;
};

/**
 * Content accepted by {@link LazyFile} and {@link LazyBlob}. Either eager blob
 * parts or a {@link LazyFileContent}.
 */
export type LazyableFileContent = Array<BlobPart> | LazyFileContent;
