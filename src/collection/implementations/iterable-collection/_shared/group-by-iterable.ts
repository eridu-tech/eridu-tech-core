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
export class GroupByIterable<TInput, TOutput = TInput> implements Iterable<
    [TOutput, ICollection<TInput>]
> {
    #collection: ICollection<TInput>;
    #selectFn: Map<TInput, ICollection<TInput>, TOutput>;
    #makeCollection: <TInput_>(
        iterable: Iterable<TInput_>,
    ) => ICollection<TInput_>;

    constructor(
        collection: ICollection<TInput>,
        selectFn: Map<TInput, ICollection<TInput>, TOutput> = (item) =>
            item as unknown as TOutput,

        makeCollection: <TInput_>(
            iterable: Iterable<TInput_>,
        ) => ICollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#selectFn = selectFn;
        this.#makeCollection = makeCollection;
    }

    *[Symbol.iterator](): Iterator<[TOutput, ICollection<TInput>]> {
        const map = new Map<TOutput, Array<TInput>>();
        for (const [index, item] of this.#collection.entries()) {
            const key = resolveInvocable(this.#selectFn)(
                item,
                index,
                this.#collection,
            );
            let array = map.get(key);
            if (array === undefined) {
                array = [];
                map.set(key, array);
            }
            array.push(item);
            map.set(key, array);
        }
        yield* this.#makeCollection(map).map<[TOutput, ICollection<TInput>]>(
            ([key, value]) => [key, this.#makeCollection(value)],
        );
    }
}
