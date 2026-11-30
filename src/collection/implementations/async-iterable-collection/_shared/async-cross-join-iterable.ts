/**
 * @module Collection
 */

import {
    resolveAsyncIterableValue,
    isAsyncIterable,
    isIterable,
} from "@/utilities/_module-exports.js";

import type {
    IAsyncCollection,
    CrossJoinResult,
} from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncCrossJoinIterable<TInput, TExtended> implements AsyncIterable<
    CrossJoinResult<TInput, TExtended>
> {
    #collection: IAsyncCollection<TInput>;
    #iterable: AsyncIterableValue<TExtended>;
    #makeCollection: <TInput_>(
        iterable_: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        iterable: AsyncIterableValue<TExtended>,
        makeCollection: <TInput_>(
            iterable_: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#iterable = iterable;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<
        CrossJoinResult<TInput, TExtended>
    > {
        for await (const itemA of this.#collection) {
            for await (const itemB of resolveAsyncIterableValue(
                this.#iterable,
            )) {
                let collection = this.#makeCollection<TInput | TExtended>([]);
                if (
                    isIterable<TInput | TExtended>(itemA) ||
                    isAsyncIterable<TInput | TExtended>(itemA)
                ) {
                    collection = collection.append(itemA);
                } else {
                    collection = collection.append([itemA]);
                }
                if (
                    isIterable<TInput | TExtended>(itemB) ||
                    isAsyncIterable<TInput | TExtended>(itemB)
                ) {
                    collection = collection.append(itemB);
                } else {
                    collection = collection.append([itemB]);
                }
                yield (await collection.toArray()) as CrossJoinResult<
                    TInput,
                    TExtended
                >;
            }
        }
    }
}
