/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    PredicateInvocable,
    ICollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class PartionIterable<TInput> implements Iterable<ICollection<TInput>> {
    #collection: ICollection<TInput>;
    #predicateFn: PredicateInvocable<TInput, ICollection<TInput>>;
    #makeCollection: <TInput_>(
        iterable: Iterable<TInput_>,
    ) => ICollection<TInput_>;

    constructor(
        collection: ICollection<TInput>,
        predicateFn: PredicateInvocable<TInput, ICollection<TInput>>,

        makeCollection: <TInput_>(
            iterable: Iterable<TInput_>,
        ) => ICollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<ICollection<TInput>> {
        const arrayA: Array<TInput> = [];
        const arrayB: Array<TInput> = [];
        for (const [index, item] of this.#collection.entries()) {
            if (
                resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                arrayA.push(item);
            } else {
                arrayB.push(item);
            }
        }
        yield this.#makeCollection(arrayA);
        yield this.#makeCollection(arrayB);
    }
}
