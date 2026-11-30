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
export class ChunkWhileIterable<TInput> implements Iterable<
    ICollection<TInput>
> {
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
        const array: Array<TInput> = [];
        for (const [index, item] of this.#collection.entries()) {
            if (index === 0) {
                array.push(item);
            } else if (
                resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#makeCollection(array),
                )
            ) {
                array.push(item);
            } else {
                yield this.#makeCollection(array);
                array.length = 0;
                array.push(item);
            }
        }
        yield this.#makeCollection(array);
    }
}
