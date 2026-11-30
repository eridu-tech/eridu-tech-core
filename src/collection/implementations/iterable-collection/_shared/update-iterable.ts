/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    PredicateInvocable,
    ICollection,
    Map,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class ChangeIterable<
    TInput,
    TFilterOutput extends TInput,
    TMapOutput,
> implements Iterable<TInput | TFilterOutput | TMapOutput> {
    #collection: ICollection<TInput>;
    #predicateFn: PredicateInvocable<
        TInput,
        ICollection<TInput>,
        TFilterOutput
    >;
    #mapFn: Map<TFilterOutput, ICollection<TInput>, TMapOutput>;

    constructor(
        collection: ICollection<TInput>,
        predicateFn: PredicateInvocable<
            TInput,
            ICollection<TInput>,
            TFilterOutput
        >,
        mapFn: Map<TFilterOutput, ICollection<TInput>, TMapOutput>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#mapFn = mapFn;
    }

    *[Symbol.iterator](): Iterator<TInput | TFilterOutput | TMapOutput> {
        for (const [index, item] of this.#collection.entries()) {
            if (
                resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                yield resolveInvocable(this.#mapFn)(
                    item as TFilterOutput,
                    index,
                    this.#collection,
                );
            } else {
                yield item;
            }
        }
    }
}
