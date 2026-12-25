/**
 * Resolves to `Map<TKey, TValue>` when `TInput` is a two element tuple or readonly tuple, and to `never` otherwise.
 * Collection `toMap` methods use it so the result type follows the tuple items.
 *
 * @template TInput - The collection item type processed by `toMap`.
 */
export type EnsureMap<TInput> = TInput extends
    | [infer TKey, infer TValue]
    | readonly [infer TKey, infer TValue]
    ? globalThis.Map<TKey, TValue>
    : never;
