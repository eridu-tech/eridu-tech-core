/**
 * @module HttpRouter
 */

/**
 * Whether the given header name is the `Set-Cookie` header.
 *
 * @internal
 */
export function isSetCookieHeader(headerName: string): boolean {
    return headerName.toLowerCase() === "set-cookie";
}
