/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncRepeatIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #amount: number;
    #makeAsyncCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        amount: number,
        makeAsyncCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#amount = amount;
        this.#makeAsyncCollection = makeAsyncCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        let collection = this.#makeAsyncCollection<TInput>([]);
        for (let index = 0; index < this.#amount; index++) {
            collection = collection.append(this.#collection);
        }
        yield* collection;
    }
}
