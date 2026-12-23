/**
 * @module Utilities
 */

import { arrayLikeToIterable } from "@/utilities/impl/core/functions/array-like-to-iterable.js";
import { isIterable } from "@/utilities/impl/core/functions/is-iterable.js";

import type { IterableValue } from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export function resolveIterableValue<TItem>(iterableValue: IterableValue<TItem>): Iterable<TItem> {
    if (isIterable(iterableValue)) {
        return iterableValue;
    }

    return arrayLikeToIterable(iterableValue);
}
