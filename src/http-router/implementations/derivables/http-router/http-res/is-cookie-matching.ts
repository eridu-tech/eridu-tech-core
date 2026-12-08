/**
 * @module HttpRouter
 */

/**
 * Whether the given `Set-Cookie` header value belongs to the cookie with the
 * given name.
 *
 * @internal
 */
export function isCookieMatching(
    headerValue: string,
    cookieName: string,
): boolean {
    const equalityCharIndex = headerValue.indexOf("=");
    if (equalityCharIndex === -1) {
        throw new TypeError(
            "Invalid Set-Cookie header: missing '=' delimiter.",
        );
    }
    const extractedCookieName = headerValue.slice(0, equalityCharIndex).trim();
    return extractedCookieName === cookieName;
}
