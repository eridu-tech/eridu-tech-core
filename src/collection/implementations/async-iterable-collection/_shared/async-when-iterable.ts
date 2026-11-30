/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    AsyncModifier,
    IAsyncCollection,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class AsyncWhenIterable<TInput, TExtended> implements AsyncIterable<
    TInput | TExtended
> {
    #collection: IAsyncCollection<TInput>;
    #condition: () => boolean | PromiseLike<boolean>;
    #callback: AsyncModifier<
        IAsyncCollection<TInput>,
        IAsyncCollection<TExtended>
    >;

    constructor(
        collection: IAsyncCollection<TInput>,
        condition: () => boolean | PromiseLike<boolean>,
        callback: AsyncModifier<
            IAsyncCollection<TInput>,
            IAsyncCollection<TExtended>
        >,
    ) {
        this.#collection = collection;
        this.#condition = condition;
        this.#callback = callback;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TInput | TExtended> {
        if (await this.#condition()) {
            yield* await resolveInvocable(this.#callback)(this.#collection);
            return;
        }
        yield* this.#collection as IAsyncCollection<TInput | TExtended>;
    }
}
