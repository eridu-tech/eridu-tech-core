/**
 * Removes function types from `TType`.
 *
 * @template TType - The union type to filter.
 */
export type NoneFunc<TType> = Exclude<TType, (...args: Array<unknown>) => unknown>;
