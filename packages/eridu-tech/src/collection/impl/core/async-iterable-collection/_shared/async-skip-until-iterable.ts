/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { AsyncPredicate, IAsyncCollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncSkipUntilIterable<TInput> implements AsyncIterable<TInput> {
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
        let hasMatched = false,
            index = 0;
        for await (const item of this.#collection) {
            if (!hasMatched) {
                hasMatched = await resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                );
            }
            if (hasMatched) {
                yield item;
            }
            index++;
        }
    }
}
