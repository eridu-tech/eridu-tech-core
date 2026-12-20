/**
 * @module ExecutionContext
 */

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

/**
 * Returns `true` when `value` is a {@link ContextToken}.
 *
 * @internal
 */
export function isContextToken(value: unknown): value is ContextToken {
    return (
        typeof value === "object" &&
        value !== null &&
        "contextKey" in value &&
        typeof value.contextKey === "symbol"
    );
}
