/**
 * @module HttpRouter
 */

import { isCookieMatching } from "@/http-router/implementations/derivables/http-router/http-res/is-cookie-matching.js";
import { isSetCookieHeader } from "@/http-router/implementations/derivables/http-router/http-res/is-set-cookie-header.js";

/**
 * Whether the headers contain cookies, optionally restricted to the cookie
 * with the given name.
 *
 * @internal
 */
export function hasCookies(headers: Headers, name?: string): boolean {
    const cookies = [...headers].filter(([headerName]) =>
        isSetCookieHeader(headerName),
    );

    if (name === undefined) {
        return cookies.length !== 0;
    }

    if (typeof name !== "string") {
        throw new TypeError("Cookie name must be a string.");
    }

    return cookies.some(([_headerName, headerValue]) =>
        isCookieMatching(headerValue, name),
    );
}
