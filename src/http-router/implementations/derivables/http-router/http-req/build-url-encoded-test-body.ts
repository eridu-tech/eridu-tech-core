/**
 * @module HttpRouter
 */

import type { TestReqUrlEncodedBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";

/**
 * Builds a URL-encoded test request body and sets the matching content type
 * header.
 *
 * @internal
 */
export function buildUrlEncodedTestBody(
    finalHeaders: Headers,
    body: TestReqUrlEncodedBody,
): string {
    const searchParams = new URLSearchParams(
        [...Object.entries(body.data)].filter(
            (entry): entry is [string, string] => {
                const [_key, value] = entry;
                return value !== undefined;
            },
        ),
    );
    finalHeaders.set("Content-Type", "application/x-www-form-urlencoded");
    return String(searchParams);
}
