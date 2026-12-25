/**
 * A value that may be returned directly or wrapped in a `PromiseLike`.
 *
 * @template TValue - The resolved value type.
 */
export type Promisable<TValue> = TValue | PromiseLike<TValue>;
