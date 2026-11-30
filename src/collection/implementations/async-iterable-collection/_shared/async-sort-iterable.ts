/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    Comparator,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncSortIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #comparator?: Comparator<TInput>;

    constructor(
        collection: IAsyncCollection<TInput>,
        comparator?: Comparator<TInput>,
    ) {
        this.#collection = collection;
        this.#comparator = comparator;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        if (this.#comparator === undefined) {
            yield* [...(await this.#collection.toArray())].sort();
            return;
        }
        yield* [...(await this.#collection.toArray())].sort(
            resolveInvocable(this.#comparator),
        );
    }
}
