/**
 * @module Utilities
 */

/**
 * @internal
 */
export function isAsyncIterable<TItem>(
    // oxlint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/explicit-module-boundary-types
    value: any,
): value is AsyncIterable<TItem> {
    return (
        value !== null &&
        value !== undefined &&
        typeof value === "object" &&
        // oxlint-disable-next-line @typescript-eslint/no-unsafe-member-access
        typeof value[Symbol.asyncIterator] === "function"
    );
}
