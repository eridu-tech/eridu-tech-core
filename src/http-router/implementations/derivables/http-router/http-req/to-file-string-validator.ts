/**
 * @module HttpRouter
 */

import { callInvocable, isInvocable } from "@/utilities/_module-exports.js";

import type { FileStringValidator } from "@/http-router/contracts/_module-exports.js";

/**
 * Converts a file metadata validation — an exact string, a regular
 * expression, or a custom validator — into a {@link FileStringValidator}.
 *
 * A `RegExp` that fails to match has its `lastIndex` reset so the same global
 * expression keeps working on later values.
 *
 * @internal
 */
export function toFileStringValidator(
    validation: string | RegExp | FileStringValidator,
): FileStringValidator {
    return (value) => {
        if (typeof validation === "string" && value !== validation) {
            return `Expected "${validation}" but received "${value}".`;
        }

        if (
            validation instanceof RegExp &&
            !new RegExp(validation).test(value)
        ) {
            return `Value "${value}" does not match the pattern ${String(validation)}.`;
        }

        if (isInvocable(validation)) {
            return callInvocable(validation, value);
        }
        return null;
    };
}
