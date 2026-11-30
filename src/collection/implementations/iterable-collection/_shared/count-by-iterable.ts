/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    ICollection,
    Map,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class CountByIterable<TInput, TOutput = TInput> implements Iterable<
    [TOutput, number]
> {
    #collection: ICollection<TInput>;
    #selectFn: Map<TInput, ICollection<TInput>, TOutput>;

    constructor(
        collection: ICollection<TInput>,
        selectFn: Map<TInput, ICollection<TInput>, TOutput> = (item) =>
            item as unknown as TOutput,
    ) {
        this.#collection = collection;
        this.#selectFn = selectFn;
    }

    *[Symbol.iterator](): Iterator<[TOutput, number]> {
        const map = new Map<TOutput, number>();
        for (const [index, item] of this.#collection.entries()) {
            const key = resolveInvocable(this.#selectFn)(
                item,
                index,
                this.#collection,
            );
            if (!map.has(key)) {
                map.set(key, 0);
            }
            const counter = map.get(key);
            if (counter !== undefined) {
                map.set(key, counter + 1);
            }
        }
        yield* map;
    }
}
