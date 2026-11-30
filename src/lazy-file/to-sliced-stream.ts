/**
 * @module LazyFile
 */

import { normalizeSliceIndex } from "@/lazy-file/get-offset-size.js";

/**
 * @internal
 */
export class ToSlicedStream implements AsyncIterable<Uint8Array<ArrayBuffer>> {
    readonly #stream: AsyncIterable<Uint8Array<ArrayBuffer>>;
    readonly #totalByteLength: number;
    readonly #start: number;
    readonly #end: number | undefined;

    constructor(
        stream: AsyncIterable<Uint8Array<ArrayBuffer>>,
        totalByteLength: number,
        start: number,
        end: number | undefined,
    ) {
        this.#stream = stream;
        this.#totalByteLength = totalByteLength;
        this.#start = start;
        this.#end = end;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array<ArrayBuffer>> {
        const start = normalizeSliceIndex(this.#start, this.#totalByteLength);
        const end = normalizeSliceIndex(
            this.#end ?? this.#totalByteLength,
            this.#totalByteLength,
        );

        if (start >= end) {
            return;
        }

        let offset = 0;
        for await (const chunk of this.#stream) {
            const chunkStart = offset;
            const chunkEnd = offset + chunk.byteLength;
            offset = chunkEnd;

            if (chunkEnd <= start) {
                continue;
            }
            if (chunkStart >= end) {
                break;
            }

            const from = Math.max(start - chunkStart, 0);
            const to = Math.min(end - chunkStart, chunk.byteLength);
            yield chunk.subarray(from, to);
        }
    }
}
