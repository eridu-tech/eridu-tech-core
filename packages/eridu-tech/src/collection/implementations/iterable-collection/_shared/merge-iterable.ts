/**
 * @module Collection
 */

import { resolveIterableValue } from "@/utilities/_module-exports.js";

import type { IterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class MergeIterable<TInput> implements Iterable<TInput> {
    #iterables: IterableValue<IterableValue<TInput>>;

    constructor(iterables: IterableValue<IterableValue<TInput>>) {
        this.#iterables = iterables;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        for (const iterable of resolveIterableValue(this.#iterables)) {
            yield* resolveIterableValue(iterable);
        }
    }
}
