/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncChunkIterable<TInput> implements AsyncIterable<
    IAsyncCollection<TInput>
> {
    #collection: IAsyncCollection<TInput>;
    #chunkSize: number;
    #makeCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        chunkSize: number,
        makeCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#chunkSize = chunkSize;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<IAsyncCollection<TInput>> {
        const array: Array<TInput> = [];
        let currentChunkSize = 0;
        let isFirstIteration = true;
        for await (const item of this.#collection) {
            currentChunkSize %= this.#chunkSize;
            const isFilled = currentChunkSize === 0;
            if (!isFirstIteration && isFilled) {
                yield this.#makeCollection(array);
                array.length = 0;
            }
            array.push(item);
            currentChunkSize++;
            isFirstIteration = false;
        }
        const hasRest = currentChunkSize !== 0;
        if (hasRest) {
            yield this.#makeCollection(array);
        }
    }
}
