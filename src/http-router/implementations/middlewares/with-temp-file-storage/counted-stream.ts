/**
 * @module HttpRouter
 */

import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";

/**
 * A byte stream that counts the bytes it yields while it's consumed, which gives
 * the real size of streams whose length isn't known upfront.
 *
 * The stream can be consumed only once.
 *
 * @internal
 */
export class CountedStream implements FileAdapterStream {
    /**
     * Number of bytes yielded so far. It's only the final size once the stream
     * has been consumed to the end.
     */
    private _byteLength = 0;

    get byteLength(): number {
        return this._byteLength;
    }

    constructor(private readonly source: FileAdapterStream) {}

    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        for await (const chunk of this.source) {
            this._byteLength += chunk.byteLength;
            yield chunk;
        }
    }
}
