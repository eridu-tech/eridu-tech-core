/**
 * @module HttpRouter
 */

import { hasCookies } from "@/http-router/implementations/derivables/http-router/http-res/has-cookies.js";
import { isCookieMatching } from "@/http-router/implementations/derivables/http-router/http-res/is-cookie-matching.js";
import { serializeCookieRemoval } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie-removal.js";

import type { CookieScope } from "@/http-router/contracts/_module-exports.js";

/**
 * Removes the cookie with the given name from the headers by emitting an
 * expired `Set-Cookie` header for it, replacing an existing one when present.
 *
 * @internal
 */
export function removeCookie(
    headers: Headers,
    name: string,
    settings?: CookieScope,
): void {
    if (typeof name !== "string") {
        throw new TypeError("Cookie name must be a string.");
    }

    if (!hasCookies(headers, name)) {
        headers.append("Set-Cookie", serializeCookieRemoval(name, settings));
        return;
    }

    const cookies = headers.getSetCookie();
    headers.delete("Set-Cookie");
    for (const cookie of cookies) {
        if (isCookieMatching(cookie, name)) {
            headers.append(
                "Set-Cookie",
                serializeCookieRemoval(name, settings),
            );
            continue;
        }

        headers.append("Set-Cookie", cookie);
    }
}
