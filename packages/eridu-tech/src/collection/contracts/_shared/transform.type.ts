import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Callback used by collection `pipe` methods. It receives a value and returns a transformed result.
 *
 * @template TInput - The input value type.
 * @template TOutput - The transformed result type.
 */
export type Transform<TInput, TOutput> = Invocable<[value: TInput], TOutput>;

/**
 * Async callback used by async collection `pipe` methods. It receives a value and returns a promise of the transformed result.
 *
 * @template TInput - The input value type.
 * @template TOutput - The result type the returned promise resolves to.
 */
export type AsyncTransform<TInput, TOutput> = Invocable<[value: TInput], Promisable<TOutput>>;
