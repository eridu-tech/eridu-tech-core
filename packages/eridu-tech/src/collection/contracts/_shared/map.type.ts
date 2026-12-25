import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Callback that maps each collection item to a new value in collection `map` and related methods.
 * It receives the item, its zero based index, and the collection.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The value type returned by the callback.
 */
export type Map<TInput, TCollection, TOutput> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    TOutput
>;

/**
 * Async callback that maps each collection item to a new value in async collection `map` and related methods.
 * It receives the item, its zero based index, and the collection, and may return a promise.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The value type the callback or its promise resolves to.
 */
export type AsyncMap<TInput, TCollection, TOutput> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<TOutput>
>;
