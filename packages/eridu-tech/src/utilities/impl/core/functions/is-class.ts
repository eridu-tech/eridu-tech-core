/**
 * @module Utilities
 */

import type { AnyClass } from "@/utilities/contracts/_module-exports.js";

/**
 *
 * @internal
 */
export function isClass(value: unknown): value is AnyClass {
    if (typeof value !== "function") {
        return false;
    }
    const prototype = (value as { prototype?: { constructor?: unknown } }).prototype;
    const constructor = prototype?.constructor;
    return (
        typeof constructor === "function" &&
        Function.prototype.toString.call(constructor).startsWith("class")
    );
}
