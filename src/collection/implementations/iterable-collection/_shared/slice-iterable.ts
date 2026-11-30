/**
 * @module Collection
 */

import type { ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class SliceIterable<TInput> implements Iterable<TInput> {
    #collection: ICollection<TInput>;
    #start: number | undefined;
    #end: number | undefined;

    constructor(
        collection: ICollection<TInput>,
        start: number | undefined,
        end: number | undefined,
    ) {
        this.#collection = collection;
        this.#start = start;
        this.#end = end;
    }

    *[Symbol.iterator](): Iterator<TInput> {
        const size = this.#collection.size();
        let start = this.#start;
        let end = this.#end;
        if (start === undefined) {
            start = 0;
        }
        if (end === undefined) {
            end = size;
        }
        if (start < 0) {
            start = size + start;
        }
        if (end < 0) {
            end = size + end;
        }
        yield* this.#collection.filter((_item, index) => {
            return start <= index && index < end;
        });
    }
}
