/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class RepeatIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #amount: number;
    #makeCollection: <TInput_>(
        iterable: Iterable<TInput_>,
    ) => ICollection<TInput_>;

    constructor(
        collection: ICollection<TInput>,
        amount: number,
        makeCollection: <TInput_>(
            iterable: Iterable<TInput_>,
        ) => ICollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#amount = amount;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        let collection = this.#makeCollection<TInput>([]);
        for (let index = 0; index < this.#amount; index++) {
            collection = collection.append(this.#collection);
        }
        yield* collection;
    }
}
