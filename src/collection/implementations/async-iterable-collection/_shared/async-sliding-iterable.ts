/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncSlidingIteralbe<TInput> implements AsyncIterable<
    IAsyncCollection<TInput>
> {
    #collection: IAsyncCollection<TInput>;
    #chunkSize: number;
    #step: number;

    constructor(
        collection: IAsyncCollection<TInput>,
        chunkSize: number,
        step: number,
    ) {
        this.#collection = collection;
        this.#chunkSize = chunkSize;
        this.#step = step;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<IAsyncCollection<TInput>> {
        if (this.#step <= 0) {
            return;
        }
        const size = await this.#collection.size();

        for (let index = 0; index < size; index += this.#step) {
            const start = index;
            const end = index + this.#chunkSize;

            yield this.#collection.slice(start, end);

            if (end >= size) {
                break;
            }
        }
    }
}
