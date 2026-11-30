/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncPredicate,
    AsyncMap,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncChangeIterable<
    TInput,
    TFilterOutput extends TInput,
    TMapOutput,
> implements AsyncIterable<TInput | TFilterOutput | TMapOutput> {
    #collection: IAsyncCollection<TInput>;
    #predicateFn: AsyncPredicate<
        TInput,
        IAsyncCollection<TInput>,
        TFilterOutput
    >;
    #mapFn: AsyncMap<TFilterOutput, IAsyncCollection<TInput>, TMapOutput>;

    constructor(
        collection: IAsyncCollection<TInput>,
        predicateFn: AsyncPredicate<
            TInput,
            IAsyncCollection<TInput>,
            TFilterOutput
        >,
        mapFn: AsyncMap<TFilterOutput, IAsyncCollection<TInput>, TMapOutput>,
    ) {
        this.#collection = collection;
        this.#predicateFn = predicateFn;
        this.#mapFn = mapFn;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<
        TInput | TFilterOutput | TMapOutput
    > {
        for await (const [index, item] of this.#collection.entries()) {
            if (
                await resolveInvocable(this.#predicateFn)(
                    item,
                    index,
                    this.#collection,
                )
            ) {
                yield resolveInvocable(this.#mapFn)(
                    item as TFilterOutput,
                    index,
                    this.#collection,
                );
            } else {
                yield item;
            }
        }
    }
}
