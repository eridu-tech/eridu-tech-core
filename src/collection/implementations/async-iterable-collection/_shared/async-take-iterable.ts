/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncTakeIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #limit: number;

    constructor(collection: IAsyncCollection<TInput>, limit: number) {
        this.#collection = collection;
        this.#limit = limit;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        if (this.#limit < 0) {
            this.#limit = (await this.#collection.size()) + this.#limit;
        }
        yield* this.#collection.takeWhile(
            (_item, index) => index < this.#limit,
        );
    }
}
