/**
 * @module Utilities
 */

import { arrayLikeToIterable } from "@/utilities/impl/core/functions/array-like-to-iterable.js";
import { isArrayLike } from "@/utilities/impl/core/functions/is-array-like.js";
import { isIterable } from "@/utilities/impl/core/functions/is-iterable.js";
import { iterableToAsyncIterable } from "@/utilities/impl/core/functions/iterable-to-async-iterable.js";

import type { AsyncIterableValue } from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export function resolveAsyncIterableValue<TItem>(
    iterableValue: AsyncIterableValue<TItem>,
): AsyncIterable<TItem> {
    if (isIterable(iterableValue)) {
        return iterableToAsyncIterable(iterableValue);
    }

    if (isArrayLike(iterableValue)) {
        return iterableToAsyncIterable(arrayLikeToIterable(iterableValue));
    }

    return iterableValue;
}
