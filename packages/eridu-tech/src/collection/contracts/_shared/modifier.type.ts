import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Callback that transforms a whole collection into a new collection.
 * Conditional methods such as `when`, `whenEmpty`, `whenNot`, and `whenNotEmpty` invoke it.
 *
 * @template TInput - The collection type passed to the callback.
 * @template TOutput - The value type returned by the callback.
 */
export type Modifier<TInput, TOutput> = Invocable<[collection: TInput], TOutput>;

/**
 * Async callback that transforms a whole async collection into a new collection.
 * Conditional async methods such as `when`, `whenEmpty`, `whenNot`, and `whenNotEmpty` invoke it and await the returned promise.
 *
 * @template TInput - The collection type passed to the callback.
 * @template TOutput - The collection type the returned promise resolves to.
 */
export type AsyncModifier<TInput, TOutput> = Invocable<[collection: TInput], Promisable<TOutput>>;
