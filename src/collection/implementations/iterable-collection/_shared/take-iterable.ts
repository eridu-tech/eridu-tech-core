/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class TakeIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #limit: number;

    constructor(collection: ICollection<TInput>, limit: number) {
        this.#collection = collection;
        this.#limit = limit;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        if (this.#limit < 0) {
            this.#limit = this.#collection.size() + this.#limit;
        }
        yield* this.#collection.takeWhile(
            (_item, index) => index < this.#limit,
        );
    }
}
