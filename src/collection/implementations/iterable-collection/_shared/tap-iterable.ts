/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    ICollection,
    Tap,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class TapIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #callback: Tap<ICollection<TInput>>;

    constructor(
        collection: ICollection<TInput>,
        callback: Tap<ICollection<TInput>>,
    ) {
        this.#collection = collection;
        this.#callback = callback;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        resolveInvocable(this.#callback)(this.#collection);
        yield* this.#collection;
    }
}
