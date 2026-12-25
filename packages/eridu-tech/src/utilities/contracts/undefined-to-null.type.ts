/**
 * Replaces `undefined` with `null` in `T`.
 * When `T` does not include `undefined`, the type is returned unchanged.
 *
 * @template T - The type to normalize.
 */
export type UndefinedToNull<T> = Exclude<T, undefined> | (undefined extends T ? null : never);
