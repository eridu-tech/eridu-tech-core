/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncSliceIterable<TInput> implements AsyncIterable<TInput> {
    #collection: IAsyncCollection<TInput>;
    #start: number | undefined;
    #end: number | undefined;

    constructor(
        collection: IAsyncCollection<TInput>,
        start: number | undefined,
        end: number | undefined,
    ) {
        this.#collection = collection;
        this.#start = start;
        this.#end = end;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput> {
        const size = await this.#collection.size();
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
