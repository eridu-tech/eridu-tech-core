/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { Comparator } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class SortIterable<TInput> implements Iterable<TInput> {
    #iterable: Iterable<TInput>;
    #comparator?: Comparator<TInput>;

    constructor(iterable: Iterable<TInput>, comparator?: Comparator<TInput>) {
        this.#iterable = iterable;
        this.#comparator = comparator;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        if (this.#comparator === undefined) {
            yield* [...this.#iterable].sort();
            return;
        }
        yield* [...this.#iterable].sort(resolveInvocable(this.#comparator));
    }
}
