/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class SlidingIteralbe<TInput> implements Iterable<ICollection<TInput>> {
    #collection: ICollection<TInput>;
    #chunkSize: number;
    #step: number;

    constructor(
        collection: ICollection<TInput>,
        chunkSize: number,
        step: number,
    ) {
        this.#collection = collection;
        this.#chunkSize = chunkSize;
        this.#step = step;
    }

    *[Symbol.iterator](): Iterator<ICollection<TInput>> {
        if (this.#step <= 0) {
            return;
        }
        const size = this.#collection.size();

        for (let index = 0; index < size; index += this.#step) {
            const start = index;
            const end = index + this.#chunkSize;

            yield this.#collection.slice(start, end);

            if (end >= size) {
                break;
            }
        }
    }
}
