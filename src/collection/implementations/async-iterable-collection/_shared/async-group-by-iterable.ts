/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncMap,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";
import type { AsyncIterableValue } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class AsyncGroupByIterable<
    TInput,
    TOutput = TInput,
> implements AsyncIterable<[TOutput, IAsyncCollection<TInput>]> {
    #collection: IAsyncCollection<TInput>;
    #selectFn: AsyncMap<TInput, IAsyncCollection<TInput>, TOutput>;
    #makeCollection: <TInput_>(
        iterable: AsyncIterableValue<TInput_>,
    ) => IAsyncCollection<TInput_>;

    constructor(
        collection: IAsyncCollection<TInput>,
        selectFn: AsyncMap<TInput, IAsyncCollection<TInput>, TOutput> = (
            item,
        ) => item as unknown as TOutput,

        makeCollection: <TInput_>(
            iterable: AsyncIterableValue<TInput_>,
        ) => IAsyncCollection<TInput_>,
    ) {
        this.#collection = collection;
        this.#selectFn = selectFn;
        this.#makeCollection = makeCollection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<
        [TOutput, IAsyncCollection<TInput>]
    > {
        const map = new Map<TOutput, Array<TInput>>();
        for await (const [index, item] of this.#collection.entries()) {
            const key = await resolveInvocable(this.#selectFn)(
                item,
                index,
                this.#collection,
            );
            let array = map.get(key);
            if (array === undefined) {
                array = [];
                map.set(key, array);
            }
            array.push(item);
            map.set(key, array);
        }
        yield* this.#makeCollection(map).map<
            [TOutput, IAsyncCollection<TInput>]
        >(([key, value]) => [key, this.#makeCollection(value)]);
    }
}
