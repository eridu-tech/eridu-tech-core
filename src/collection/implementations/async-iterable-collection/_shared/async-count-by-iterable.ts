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
export class AsyncCountByIterable<
    TInput,
    TOutput = TInput,
> implements AsyncIterable<[TOutput, number]> {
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

    async *[Symbol.asyncIterator](): AsyncIterator<[TOutput, number]> {
        const map = new Map<TOutput, number>();
        for await (const [index, item] of this.#collection.entries()) {
            const key = await resolveInvocable(this.#callback)(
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
