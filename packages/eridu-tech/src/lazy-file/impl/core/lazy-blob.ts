/**
 * @module LazyFile
 */

import { BlobContent } from "@/lazy-file/impl/core/blob-content.js";
import { resolveLazyableFileContent } from "@/lazy-file/impl/core/resolve-lazyable-file-content.js";

import type { LazyableFileContent } from "@/lazy-file/impl/core/types.js";

/**
 * IMPORT_PATH: `"eridu-tech/lazy-file"`
 * @group Derivables
 */
export class LazyBlob extends Blob {
    readonly #content: BlobContent;

    constructor(blobParts: LazyableFileContent, options?: BlobPropertyBag) {
        super([], options);
        this.#content = new BlobContent(
            resolveLazyableFileContent(blobParts),
            (...args) => new LazyBlob(...args),
        );
    }

    /**
     * Returns the blob's contents as an [`ArrayBuffer`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer).
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer)
     */
    override async arrayBuffer(): Promise<ArrayBuffer> {
        return this.#content.arrayBuffer();
    }

    /**
     * Returns the blob's contents as a byte array.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/bytes)
     */
    override async bytes(): Promise<Uint8Array<ArrayBuffer>> {
        return this.#content.bytes();
    }

    /**
     * The size of the blob in bytes.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/size)
     */
    override get size(): number {
        return this.#content.size;
    }

    /**
     * Returns a new [`Blob`](https://developer.mozilla.org/en-US/docs/Web/API/Blob) that contains the data in the specified range.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/slice)
     */
    override slice(start?: number, end?: number, contentType?: string): Blob {
        return this.#content.slice(start, end, contentType);
    }

    /**
     * Returns a stream that can be used to read the blob's contents.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/stream)
     */
    override stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
        return this.#content.stream();
    }

    /**
     * Returns the blob's contents as a string.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/text)
     */
    override async text(): Promise<string> {
        return this.#content.text();
    }
}
