/**
 * @module Utilities
 */

import { isIterable } from "@/utilities/impl/core/functions/is-iterable.js";

/**
 * @internal
 */
export function isArrayLike<TItem>(value: unknown): value is ArrayLike<TItem> {
    return (
        !isIterable(value) &&
        typeof value === "object" &&
        value !== null &&
        typeof (value as { length?: unknown }).length === "number"
    );
}
