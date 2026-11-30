/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncPredicate,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncChunkWhileIterable<TInput> implements AsyncIterable<
    IAsyncCollection<TInput>
> {
    #collection: IAsyncCollection<TInput>;
    #predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>;
    #makeCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        predicateFn: AsyncPredicate<TInput, IAsyncCollection<TInput>>,

        makeCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<IAsyncCollection<TInput>> {
        const array: Array<TInput> = [];
        for await (const [index, item] of this.#collection.entries()) {
            if (index === 0) {
                array.push(item);
            } else if (
                await resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#makeCollection(array),
                )
            ) {
                array.push(item);
            } else {
                yield this.#makeCollection(array);
                array.length = 0;
                array.push(item);
            }
        }
        yield this.#makeCollection(array);
    }
}
