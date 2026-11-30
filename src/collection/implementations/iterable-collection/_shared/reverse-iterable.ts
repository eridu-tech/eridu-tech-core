/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class ReverseIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #chunkSize: number;
    #makeCollection: <TInput_>(
        iterable: Iterable<TInput_>,
    ) => ICollection<TInput_>;

    constructor(
        collection: ICollection<TInput>,
        chunkSize: number,

        makeCollection: <TInput_>(
            iterable: Iterable<TInput_>,
        ) => ICollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#chunkSize = chunkSize;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        yield* this.#collection
            .chunk(this.#chunkSize)
            .map((item) => this.#makeCollection<TInput>([...item].reverse()))
            .reduce(
                (collection, item) => collection.prepend(item),
                this.#makeCollection<TInput>([]),
            );
    }
}
