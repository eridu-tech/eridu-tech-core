/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class SkipIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #offset: number;

    constructor(collection: ICollection<TInput>, offset: number) {
        this.#collection = collection;
        this.#offset = offset;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        if (this.#offset < 0) {
            this.#offset = this.#collection.size() + this.#offset;
        }
        yield* this.#collection.skipWhile(
            (_item, index) => index < this.#offset,
        );
    }
}
