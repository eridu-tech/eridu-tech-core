/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncMap,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncUniqueIterable<
    TInput,
    TOutput,
> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #callback: AsyncMap<TInput, IAsyncCollection<TInput>, TOutput>;

    constructor(
        collection: IAsyncCollection<TInput>,
        callback: AsyncMap<TInput, IAsyncCollection<TInput>, TOutput> = (
            item,
        ) => item as unknown as TOutput,
    ) {
        this.#collection = collection;
        this.#callback = callback;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        const set = new Set<TOutput>([]);
        for await (const [index, item] of this.#collection.entries()) {
            const item_ = await resolveInvocable(this.#callback)(
                item,
                index,
                this.#collection,
            );
            if (!set.has(item_)) {
                yield item;
            }
            set.add(item_);
        }
    }
}
