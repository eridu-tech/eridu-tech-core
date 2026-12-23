/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { ICollection, Map } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class FlatMapIterable<TInput, TOutput> implements Iterable<TOutput> {
    #collection: ICollection<TInput>;
    #mapFn: Map<TInput, ICollection<TInput>, Iterable<TOutput>>;

    constructor(
        collection: ICollection<TInput>,
        mapFn: Map<TInput, ICollection<TInput>, Iterable<TOutput>>,
    ) {
        this.#collection = collection;
        this.#mapFn = mapFn;
    }

    *[Symbol.iterator](): Iterator<TOutput> {
        for (const [index, item] of this.#collection.entries()) {
            yield* resolveInvocable(this.#mapFn)(item, index, this.#collection);
        }
    }
}
