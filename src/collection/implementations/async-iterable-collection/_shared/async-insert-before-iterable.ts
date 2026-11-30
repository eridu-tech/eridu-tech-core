/**
 * @module Collection
 */

import {
    resolveAsyncIterableValue,
    resolveInvocable,
} from "@/utilities/_module-exports.js";

import type {
    AsyncPredicate,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncInsertBeforeIterable<
    TInput,
    TExtended,
> implements AsyncIterable<TInput | TExtended> {
    #collection: IAsyncCollection<TInput>;
    #predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>;
    #iterable: AsyncIterableValue<TInput | TExtended>;

    constructor(
        collection: IAsyncCollection<TInput>,
        predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>,
        iterable: AsyncIterableValue<TInput | TExtended>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#iterable = iterable;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput | TExtended> {
        let hasMatched = false,
            index = 0;
        for await (const item of this.#collection) {
            if (
                !hasMatched &&
                (await resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                ))
            ) {
                yield* resolveAsyncIterableValue(this.#iterable);
                hasMatched = true;
            }
            yield item;
            index++;
        }
    }
}
