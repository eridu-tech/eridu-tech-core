/**
 * @module HttpRouter
 */

import { TO_MILLISECONDS } from "@/time-span/contracts/_module-exports.js";

import type { CookieSetSettings } from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export type CookieEntry = Required<CookieSetSettings> & {
    value: string;
    name: string;
};

/**
 * Serializes a cookie entry into a `Set-Cookie` header value.
 *
 * @internal
 */
// eslint-disable-next-line sonarjs/cyclomatic-complexity
export function serializeCookie(cookie: CookieEntry): string {
    const parts: Array<string> = [];

    let name = cookie.name;
    if (cookie.prefix === "secure") {
        name = `__Secure-${cookie.name}`;
    } else if (cookie.prefix === "host") {
        name = `__Host-${cookie.name}`;
    }

    parts.push(`${name}=${cookie.value}`);

    if (cookie.expires !== null) {
        const date =
            cookie.expires instanceof Date
                ? cookie.expires
                : new Date(Date.now() + cookie.expires[TO_MILLISECONDS]());
        parts.push(`Expires=${date.toUTCString()}`);
    }

    if (cookie.maxAge !== null) {
        const seconds =
            typeof cookie.maxAge === "number"
                ? cookie.maxAge
                : Math.floor(cookie.maxAge[TO_MILLISECONDS]() / 1000);
        parts.push(`Max-Age=${String(seconds)}`);
    }

    if (cookie.domain !== null) {
        parts.push(`Domain=${cookie.domain}`);
    }

    if (cookie.path !== null) {
        parts.push(`Path=${cookie.path}`);
    }

    if (cookie.secure) {
        parts.push("Secure");
    }

    if (cookie.httpOnly) {
        parts.push("HttpOnly");
    }

    parts.push(`SameSite=${cookie.sameSite}`);

    if (cookie.priority !== null) {
        parts.push(`Priority=${cookie.priority}`);
    }

    if (cookie.partitioned) {
        parts.push("Partitioned");
    }

    return parts.join("; ").trim();
}
