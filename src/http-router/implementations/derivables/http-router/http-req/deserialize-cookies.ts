/**
 * @module HttpRouter
 */

import type { StringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Parses a raw `Cookie` header into a record of cookie name to value.
 *
 * @internal
 */
export function deserializeCookies(cookieHeader: string | null): StringInputs {
    if (cookieHeader === null) {
        return {};
    }

    const deserializedCookies = Object.fromEntries(
        cookieHeader
            .split(";")
            .filter((item) => item !== "")
            .map((item) => item.trim())
            .map<[name: string, value: string]>((item) => {
                const [name, ...rest] = item.split("=");
                const value = rest.join("=");
                if (name === undefined) {
                    throw new TypeError(
                        "Failed to parse Cookie header: missing cookie name.",
                    );
                }
                if (rest.length === 0) {
                    throw new TypeError(
                        "Failed to parse Cookie header: missing '=' delimiter in cookie entry.",
                    );
                }
                return [name.trim(), value.trim()];
            }),
    );

    return deserializedCookies;
}
