/**
 * @module Collection
 */

import { resolveAsyncIterableValue } from "@/utilities/_module-exports.js";

import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncEntriesIterable<TInput> implements AsyncIterable<
    [number, TInput]
> {
    #iterable: AsyncIterableValue<TInput>;

    constructor(iterable: AsyncIterableValue<TInput>) {
        this.#iterable = iterable;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<[number, TInput]> {
        let index = 0;
        for await (const item of resolveAsyncIterableValue(this.#iterable)) {
            yield [index, item];
            index++;
        }
    }
}
