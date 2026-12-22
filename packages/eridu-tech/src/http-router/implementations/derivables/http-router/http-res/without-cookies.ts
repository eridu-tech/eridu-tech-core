/**
 * @module HttpRouter
 */

import { isCookieMatching } from "@/http-router/implementations/derivables/http-router/http-res/is-cookie-matching.js";

/**
 * Removes cookies from the headers: all of them when no name is given, or
 * only the cookies with the given name.
 *
 * @internal
 */
export function withoutCookies(headers: Headers, name?: string): void {
    if (name === undefined) {
        headers.delete("Set-Cookie");
        return;
    }

    if (typeof name !== "string") {
        throw new TypeError("Cookie name must be a string.");
    }

    const cookies = headers.getSetCookie();
    headers.delete("Set-Cookie");
    for (const cookie of cookies) {
        if (isCookieMatching(cookie, name)) {
            continue;
        }
        headers.append("Set-Cookie", cookie);
    }
}
