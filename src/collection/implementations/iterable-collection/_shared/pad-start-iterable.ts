/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class PadStartIterable<TInput, TExtended> implements Iterable<
    TInput | TExtended
> {
    #collection: ICollection<TInput>;
    #maxLength: number;
    #fillItems: Iterable<TExtended>;
    #makeCollection: <TInput_>(
        iterable: Iterable<TInput_ | TExtended>,
    ) => ICollection<TInput_ | TExtended>;

    constructor(
        collection: ICollection<TInput>,
        maxLength: number,
        fillItems: Iterable<TExtended>,
        makeCollection: <TInput_>(
            iterable: Iterable<TInput_ | TExtended>,
        ) => ICollection<TInput_ | TExtended>,
    ) {
        this.#collection = collection;
        this.#maxLength = maxLength;
        this.#fillItems = fillItems;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<TInput | TExtended> {
        const fillCollections = this.#makeCollection<TInput>(this.#fillItems);
        const fillSize = fillCollections.size();
        const size = this.#collection.size();
        const repeat = Math.floor((this.#maxLength - size) / fillSize);
        let resultCollection: ICollection<TInput | TExtended> =
            this.#makeCollection<TInput>([]);
        for (let index = 0; index < repeat; index++) {
            resultCollection = resultCollection.append(fillCollections);
        }
        const restAmount = this.#maxLength - (repeat * fillSize + size);
        resultCollection = resultCollection.append(
            fillCollections.slice(0, restAmount),
        );
        resultCollection = resultCollection.append(this.#collection);
        yield* resultCollection;
    }
}
