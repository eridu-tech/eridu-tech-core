/**
 * @module HttpRouter
 */

import { deserializeCookies } from "@/http-router/implementations/derivables/http-router/http-req/deserialize-cookies.js";
import { serializeCookies } from "@/http-router/implementations/derivables/http-router/http-req/serialize-cookies.js";

import type { StringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Builds the test request headers, merging any cookies from the headers with
 * the given cookies and serializing the result into the `Cookie` header.
 *
 * @internal
 */
export function buildTestHeaders(
    headers: StringInputs,
    cookies: StringInputs,
): Headers {
    const finalHeaders = new Headers(
        [...Object.entries(headers)].filter(
            (pair): pair is [string, string] => {
                const [_key, value] = pair;
                return value !== undefined;
            },
        ),
    );

    const cookiesFromHeaders = deserializeCookies(finalHeaders.get("Cookie"));

    const finalCookies = {
        ...cookiesFromHeaders,
        ...cookies,
    };
    finalHeaders.set("Cookie", serializeCookies(finalCookies));

    return finalHeaders;
}
