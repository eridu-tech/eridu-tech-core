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
export class FilterIterable<
    TInput,
    TOutput extends TInput,
> implements Iterable<TOutput> {
    #collection: ICollection<TInput>;
    #predicateFn: PredicateInvocable<TInput, ICollection<TInput>, TOutput>;

    constructor(
        collection: ICollection<TInput>,
        predicateFn: PredicateInvocable<TInput, ICollection<TInput>, TOutput>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
    }

    *[Symbol.iterator](): Iterator<TOutput> {
        for (const [index, item] of this.#collection.entries()) {
            if (
                resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                yield item as TOutput;
            }
        }
    }
}
