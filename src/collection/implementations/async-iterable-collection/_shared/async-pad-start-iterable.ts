/**
 * @module Collection
 */

import type { IAsyncCollection } from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncPadStartIterable<TInput, TExtended> implements AsyncIterable<
    TInput | TExtended
> {
    #collection: IAsyncCollection<TInput>;
    #maxLength: number;
    #fillItems: AsyncIterableValue<TExtended>;
    #makeCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        maxLength: number,
        fillItems: AsyncIterableValue<TExtended>,
        makeCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#maxLength = maxLength;
        this.#fillItems = fillItems;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput | TExtended> {
        const fillCollections = this.#makeCollection(this.#fillItems);
        const fillSize = await fillCollections.size();
        const size = await this.#collection.size();
        const repeat = Math.floor((this.#maxLength - size) / fillSize);
        let resultCollection: IAsyncCollection<TInput | TExtended> =
            this.#makeCollection<TInput | TExtended>([]);
        for (let index = 0; index < repeat; index++) {
            resultCollection = resultCollection.append(fillCollections);
        }
        const restAmount = this.#maxLength - (repeat * fillSize + size);
        resultCollection = resultCollection.append(
            fillCollections.slice(0, restAmount),
        );
        resultCollection = resultCollection.append(this.#collection);
        yield* resultCollection;
    }
}
