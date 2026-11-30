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
export class AsyncFlatMapIterable<
    TInput,
    TOutput,
> implements AsyncIterable<TOutput> {
    #collection: IAsyncCollection<TInput>;
    #mapFn: AsyncMap<TInput, IAsyncCollection<TInput>, Iterable<TOutput>>;

    constructor(
        collection: IAsyncCollection<TInput>,
        mapFn: AsyncMap<TInput, IAsyncCollection<TInput>, Iterable<TOutput>>,
    ) {
        this.#collection = collection;
        this.#mapFn = mapFn;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TOutput> {
        for await (const [index, item] of this.#collection.entries()) {
            yield* await resolveInvocable(this.#mapFn)(
                item,
                index,
                this.#collection,
            );
        }
    }
}
