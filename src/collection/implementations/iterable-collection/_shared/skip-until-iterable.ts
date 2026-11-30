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
export class SkipUntilIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #predicateFn: PredicateInvocable<TInput, ICollection<TInput>>;

    constructor(
        collection: ICollection<TInput>,
        predicateFn: PredicateInvocable<TInput, ICollection<TInput>>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        let hasMatched = false;
        for (const [index, item] of this.#collection.entries()) {
            if (!hasMatched) {
                hasMatched = resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                );
            }
            if (hasMatched) {
                yield item;
            }
        }
    }
}
