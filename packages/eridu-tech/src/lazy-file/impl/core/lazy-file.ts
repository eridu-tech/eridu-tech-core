/**
 * @module LazyFile
 */

import { BlobContent } from "@/lazy-file/impl/core/blob-content.js";
import { LazyBlob } from "@/lazy-file/impl/core/lazy-blob.js";
import { resolveLazyableFileContent } from "@/lazy-file/impl/core/resolve-lazyable-file-content.js";

import type { LazyableFileContent } from "@/lazy-file/impl/core/types.js";

/**
 * IMPORT_PATH: `"eridu-tech/lazy-file"`
 * @group Derivables
 */
export class LazyFile extends File {
    readonly #content: BlobContent;

    constructor(fileBits: LazyableFileContent, fileName: string, options?: FilePropertyBag) {
        super([], fileName, options);
        this.#content = new BlobContent(
            resolveLazyableFileContent(fileBits),
            (...args) => new LazyBlob(...args),
        );
    }

    /**
     * Returns the file's content as an [`ArrayBuffer`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer).
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer)
     */
    override async arrayBuffer(): Promise<ArrayBuffer> {
        return this.#content.arrayBuffer();
    }

    /**
     * Returns the file's contents as a byte array.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/bytes)
     */
    override async bytes(): Promise<Uint8Array<ArrayBuffer>> {
        return this.#content.bytes();
    }

    /**
     * The size of the file in bytes.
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
     * Returns a stream that can be used to read the file's contents.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/stream)
     */
    override stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
        return this.#content.stream();
    }

    /**
     * Returns the file's contents as a string.
     *
     * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Blob/text)
     */
    override text(): Promise<string> {
        return this.#content.text();
    }
}
