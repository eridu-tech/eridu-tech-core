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
export class InsertBeforeIterable<TInput, TExtended> implements Iterable<
    TInput | TExtended
> {
    #collection: ICollection<TInput>;
    #predicateFn: PredicateInvocable<TInput, ICollection<TInput>>;
    #iterable: Iterable<TInput | TExtended>;

    constructor(
        collection: ICollection<TInput>,
        predicateFn: PredicateInvocable<TInput, ICollection<TInput>>,
        iterable: Iterable<TInput | TExtended>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<TInput | TExtended> {
        let hasMatched = false;
        for (const [index, item] of this.#collection.entries()) {
            if (
                !hasMatched &&
                resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                yield* this.#iterable;
                hasMatched = true;
            }
            yield item;
        }
    }
}
