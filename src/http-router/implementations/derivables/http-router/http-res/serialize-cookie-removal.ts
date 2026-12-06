/**
 * @module HttpRouter
 */

import { serializeCookie } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie.js";
import { TimeSpan } from "@/time-span/implementations/time-span.js";

import type { CookieScope } from "@/http-router/contracts/_module-exports.js";

/**
 * Serializes a `Set-Cookie` header value that removes a cookie.
 *
 * @internal
 */
export function serializeCookieRemoval(
    name: string,
    settings: CookieScope = {},
): string {
    return serializeCookie({
        path: settings.path ?? null,
        secure: settings.secure ?? false,
        domain: settings.domain ?? null,
        expires: TimeSpan.fromDays(365 * 5).toStartDate(),
        httpOnly: false,
        maxAge: 0,
        prefix: null,
        partitioned: false,
        sameSite: "Lax",
        priority: null,
        value: "",
        name,
    });
}
