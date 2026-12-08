/**
 * @module HttpRouter
 */

import { hasCookies } from "@/http-router/implementations/derivables/http-router/http-res/has-cookies.js";
import { isCookieMatching } from "@/http-router/implementations/derivables/http-router/http-res/is-cookie-matching.js";
import { serializeCookiePut } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie-put.js";

import type { CookieSetSettings } from "@/http-router/contracts/_module-exports.js";

/**
 * Sets the cookie with the given name in the headers, replacing it when it is
 * already present.
 *
 * @internal
 */
export function putCookie(
    headers: Headers,
    name: string,
    value: string,
    settings: CookieSetSettings = {},
): void {
    if (typeof name !== "string") {
        throw new TypeError("Cookie name must be a string.");
    }

    if (!hasCookies(headers, name)) {
        headers.append("Set-Cookie", serializeCookiePut(name, value, settings));
        return;
    }

    const cookies = headers.getSetCookie();
    headers.delete("Set-Cookie");
    for (const cookie of cookies) {
        if (isCookieMatching(cookie, name)) {
            headers.append(
                "Set-Cookie",
                serializeCookiePut(name, value, settings),
            );
            continue;
        }
        headers.append("Set-Cookie", cookie);
    }
}
