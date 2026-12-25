import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Callback invoked for each item by collection `forEach` methods.
 * It receives the item, its zero based index, and the collection. The return value is ignored.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 */
export type ForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    void
>;

/**
 * Async callback invoked for each item by async collection `forEach` methods.
 * It receives the item, its zero based index, and the collection. The returned promise is awaited before the next item is processed.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 */
export type AsyncForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<void>
>;
