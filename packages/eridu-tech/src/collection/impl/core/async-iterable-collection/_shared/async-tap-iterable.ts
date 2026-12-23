/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { AsyncTap, IAsyncCollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncTapIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #callback: AsyncTap<IAsyncCollection<TInput>>;

    constructor(
        collection: IAsyncCollection<TInput>,
        callback: AsyncTap<IAsyncCollection<TInput>>,
    ) {
        this.#collection = collection;
        this.#callback = callback;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        await resolveInvocable(this.#callback)(this.#collection);
        yield* this.#collection;
    }
}
