/**
 * @module HttpRouter
 */

import type { TestReqJsonBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";

/**
 * Builds a JSON test request body and sets the matching content type header.
 *
 * @internal
 */
export function buildJsonTestBody(
    finalHeaders: Headers,
    body: TestReqJsonBody,
): string {
    finalHeaders.set("Content-Type", "application/json");
    return JSON.stringify(body.data);
}
