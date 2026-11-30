/**
 * @module Collection
 */

import { isIterable } from "@/utilities/_module-exports.js";

import type {
    CrossJoinResult,
    ICollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class CrossJoinIterable<TInput, TExtended = TInput> implements Iterable<
    CrossJoinResult<TInput, TExtended>
> {
    readonly #collection: ICollection<TInput>;
    readonly #iterable: Iterable<TExtended>;
    readonly #makeCollection: <TInput_>(
        iterable_: Iterable<TInput_>,
    ) => ICollection<TInput_>;

    constructor(
        collection: ICollection<TInput>,
        iterable: Iterable<TExtended>,
        makeCollection: <TInput_>(
            iterable_: Iterable<TInput_>,
        ) => ICollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#iterable = iterable;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<CrossJoinResult<TInput, TExtended>> {
        for (const itemA of this.#collection) {
            for (const itemB of this.#iterable) {
                let collection = this.#makeCollection<TInput | TExtended>([]);
                if (isIterable<TInput | TExtended>(itemA)) {
                    collection = collection.append(itemA);
                } else {
                    collection = collection.append([itemA]);
                }
                if (isIterable<TInput | TExtended>(itemB)) {
                    collection = collection.append(itemB);
                } else {
                    collection = collection.append([itemB]);
                }
                yield collection.toArray() as CrossJoinResult<
                    TInput,
                    TExtended
                >;
            }
        }
    }
}
