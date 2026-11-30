/**
 * @module Collection
 */

import { resolveAsyncIterableValue } from "@/utilities/_module-exports.js";

import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncZipIterable<TInput, TExtended> implements AsyncIterable<
    [TInput, TExtended]
> {
    #iterableA: AsyncIterableValue<TInput>;
    #iterableB: AsyncIterableValue<TExtended>;

    constructor(
        iterableA: AsyncIterableValue<TInput>,
        iterableB: AsyncIterableValue<TExtended>,
    ) {
        this.#iterableA = iterableA;
        this.#iterableB = iterableB;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<[TInput, TExtended]> {
        const iteratorA = resolveAsyncIterableValue(this.#iterableA)[
            Symbol.asyncIterator
        ]();

        const iteratorB = resolveAsyncIterableValue(this.#iterableB)[
            Symbol.asyncIterator
        ]();

        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        while (true) {
            const itemA = await iteratorA.next(),
                itemB = await iteratorB.next();
            if (itemA.done === true || itemB.done === true) {
                break;
            }
            yield [itemA.value, itemB.value];
        }
    }
}
