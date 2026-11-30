/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncPredicate,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncTakeUntilIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>;

    constructor(
        collection: IAsyncCollection<TInput>,
        predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        for await (const [index, item] of this.#collection.entries()) {
            if (
                await resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                break;
            }
            yield item;
        }
    }
}
