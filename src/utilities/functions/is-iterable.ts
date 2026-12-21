/**
 * @module Utilities
 */

/**
 * @internal
 */
// oxlint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function isIterable<TItem>(value: any): value is Iterable<TItem> {
    return (
        typeof value === "object" &&
        // oxlint-disable-next-line @typescript-eslint/no-unsafe-member-access
        typeof value[Symbol.iterator] === "function"
    );
}
