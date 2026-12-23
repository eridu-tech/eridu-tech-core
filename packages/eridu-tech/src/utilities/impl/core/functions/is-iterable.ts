/**
 * @module Utilities
 */

/**
 * @internal
 */
export function isIterable<TItem>(value: unknown): value is Iterable<TItem> {
    return (
        typeof value === "object" &&
        value !== null &&
        typeof (value as { [Symbol.iterator]?: unknown })[Symbol.iterator] === "function"
    );
}
