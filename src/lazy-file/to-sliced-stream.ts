/**
 * @module LazyFile
 */

import { normalizeSliceIndex } from "@/lazy-file/get-offset-size.js";

/**
 * @internal
 */
export class ToSlicedStream implements AsyncIterable<Uint8Array<ArrayBuffer>> {
    constructor(
        private readonly stream: AsyncIterable<Uint8Array<ArrayBuffer>>,
        private readonly totalByteLength: number,
        private readonly start: number,
        private readonly end: number | undefined,
    ) {}

    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array<ArrayBuffer>> {
        const start = normalizeSliceIndex(this.start, this.totalByteLength);
        const end = normalizeSliceIndex(
            this.end ?? this.totalByteLength,
            this.totalByteLength,
        );

        if (start >= end) {
            return;
        }

        let offset = 0;
        for await (const chunk of this.stream) {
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
