/**
 * Result item type produced by collection `crossJoin` methods.
 * When `TInput` is a tuple, the result spreads its elements and appends `TExtended`. Otherwise the result is a pair of `TInput` and `TExtended`.
 *
 * @template TInput - The item type from the source collection.
 * @template TExtended - The item type from the joined iterable.
 */
export type CrossJoinResult<TInput, TExtended> = TInput extends [infer R, ...infer L]
    ? [R, ...L, TExtended]
    : [TInput, TExtended];
