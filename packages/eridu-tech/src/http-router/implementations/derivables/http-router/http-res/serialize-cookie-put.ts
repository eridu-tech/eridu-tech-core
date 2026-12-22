/**
 * @module HttpRouter
 */

import { serializeCookie } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie.js";

import type { CookieSetSettings } from "@/http-router/contracts/_module-exports.js";

/**
 * Serializes a `Set-Cookie` header value that sets a cookie.
 *
 * @internal
 */
// eslint-disable-next-line sonarjs/cyclomatic-complexity
export function serializeCookiePut(
    name: string,
    value: string,
    settings: CookieSetSettings = {},
): string {
    return serializeCookie({
        name,
        value,
        expires: settings.expires ?? null,
        httpOnly: settings.httpOnly ?? false,
        maxAge: settings.maxAge ?? null,
        sameSite: settings.sameSite ?? "Lax",
        priority: settings.priority ?? null,
        prefix: settings.prefix ?? null,
        partitioned: settings.partitioned ?? false,
        path: settings.path ?? null,
        secure: settings.secure ?? false,
        domain: settings.domain ?? null,
    });
}
