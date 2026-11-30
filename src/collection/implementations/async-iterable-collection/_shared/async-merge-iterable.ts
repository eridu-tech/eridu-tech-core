/**
 * @module Collection
 */

import {
    isIterable,
    resolveAsyncIterableValue,
} from "@/utilities/_module-exports.js";

import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncMergeIterable<TInput> implements AsyncIterable<TInput> {
    readonly #iterables: AsyncIterableValue<AsyncIterableValue<TInput>>;

    constructor(iterables: AsyncIterableValue<AsyncIterableValue<TInput>>) {
        this.#iterables = iterables;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        if (isIterable(this.#iterables)) {
            for (const iterable of this.#iterables) {
                yield* resolveAsyncIterableValue(iterable);
            }
        } else {
            for await (const iterable of resolveAsyncIterableValue(
                this.#iterables,
            )) {
                yield* resolveAsyncIterableValue(iterable);
            }
        }
    }
}
