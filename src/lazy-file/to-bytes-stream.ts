/**
 * @module LazyFile
 */

import type { BlobPart } from "node:buffer";

/**
 * @internal
 */
export class ToBytesStream implements AsyncIterable<Uint8Array<ArrayBuffer>> {
    readonly #encoder = new TextEncoder();

    readonly #content: Array<BlobPart>;

    constructor(content: Array<BlobPart>) {
        this.#content = content;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array<ArrayBuffer>> {
        for (const blobPart of this.#content) {
            if (typeof blobPart === "string") {
                yield this.#encoder.encode(blobPart);
            } else if (blobPart instanceof Blob) {
                yield blobPart.bytes();
            } else if (blobPart instanceof ArrayBuffer) {
                yield new Uint8Array(blobPart);
            } else {
                yield new Uint8Array(
                    blobPart.buffer,
                    blobPart.byteOffset,
                    blobPart.byteLength,
                );
            }
        }
    }
}
