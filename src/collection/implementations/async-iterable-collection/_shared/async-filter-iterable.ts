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
export class AsyncFilterIterable<
    TInput,
    TOutput extends TInput,
> implements AsyncIterable<TOutput> {
    #collection: IAsyncCollection<TInput>;
    #predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>, TOutput>;

    constructor(
        collection: IAsyncCollection<TInput>,
        predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>, TOutput>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TOutput> {
        for await (const [index, item] of this.#collection.entries()) {
            if (
                await resolveInvocable(this.#predicateFn)(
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
