/**
 * @module Collection
 */

import { resolveInvocable } from "@/utilities/_module-exports.js";

import type {
    ICollection,
    Modifier,
} from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class WhenIterable<TInput, TExtended> implements Iterable<
    TInput | TExtended
> {
    #collection: ICollection<TInput>;
    #condition: () => boolean;
    #callback: Modifier<ICollection<TInput>, ICollection<TExtended>>;

    constructor(
        collection: ICollection<TInput>,
        condition: () => boolean,
        callback: Modifier<ICollection<TInput>, ICollection<TExtended>>,
    ) {
        this.#collection = collection;
        this.#condition = condition;
        this.#callback = callback;
    }

    *[Symbol.iterator](): Iterator<TInput | TExtended> {
        if (this.#condition()) {
            yield* resolveInvocable(this.#callback)(this.#collection);
            return;
        }
        yield* this.#collection as ICollection<TInput | TExtended>;
    }
}
