/**
 * @module HttpRouter
 */

import type { StringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Serializes cookies into a `Cookie` header value.
 *
 * @internal
 */
export function serializeCookies(cookies: StringInputs): string {
    return [...Object.entries(cookies)]
        .filter((part): part is [string, string] => {
            const [_key, value] = part;
            return value !== undefined;
        })
        .map(([key, value]) => {
            return `${key}=${value}`;
        })
        .join("; ")
        .trim();
}
