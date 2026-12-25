import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Accumulator callback used by collection `reduce` methods.
 * It receives the accumulated value, the current item, its zero based index, and the collection. It returns the next accumulated value.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The accumulator and return type.
 */
export type Reduce<TInput, TCollection, TOutput> = Invocable<
    [output: TOutput, item: TInput, index: number, collection: TCollection],
    TOutput
>;

/**
 * Async accumulator callback used by async collection `reduce` methods.
 * It receives the accumulated value, the current item, its zero based index, and the collection. It returns the next accumulated value or a promise of it.
 *
 * @template TInput - The item type passed to the callback.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The accumulator and return type.
 */
export type AsyncReduce<TInput, TCollection, TOutput> = Invocable<
    [output: TOutput, item: TInput, index: number, collection: TCollection],
    Promisable<TOutput>
>;
