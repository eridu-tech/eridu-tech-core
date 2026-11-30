/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncSplitIterable<TInput> implements AsyncIterable<
    IAsyncCollection<TInput>
> {
    #collection: IAsyncCollection<TInput>;
    #chunkAmount: number;
    #makeCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        chunkAmount: number,

        makeCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#chunkAmount = chunkAmount;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<IAsyncCollection<TInput>> {
        const size = await this.#collection.size(),
            minChunkSize = Math.floor(size / this.#chunkAmount),
            restSize = size % this.#chunkAmount,
            chunkSizes = Array.from<number>({
                length: this.#chunkAmount,
            }).fill(minChunkSize);

        for (let i = 1; i <= restSize; i++) {
            const chunkIndex = (i - 1) % this.#chunkAmount;
            if (chunkSizes[chunkIndex] !== undefined) {
                chunkSizes[chunkIndex] = chunkSizes[chunkIndex] + 1;
            }
        }

        const iterator = this.#collection.toIterator();
        const array: Array<TInput> = [];
        for (const chunkSize of chunkSizes) {
            for (let i = 0; i < chunkSize; i++) {
                const item = await iterator.next();
                if (item.value !== undefined) {
                    array.push(item.value);
                }
            }
            yield this.#makeCollection(array);
            array.length = 0;
        }
    }
}
