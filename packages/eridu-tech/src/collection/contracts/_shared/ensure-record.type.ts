/**
 * Resolves to `Record<TKey, TValue>` when `TInput` is a two element tuple or readonly tuple with a `string`, `number`, or `symbol` key. Resolves to `never` otherwise.
 * Collection `toRecord` methods use it so the result type follows the tuple items.
 *
 * @template TInput - The collection item type processed by `toRecord`.
 */
export type EnsureRecord<TInput> = TInput extends
    | [infer TKey, infer TValue]
    | readonly [infer TKey, infer TValue]
    ? TKey extends string | number | symbol
        ? Record<TKey, TValue>
        : never
    : never;
