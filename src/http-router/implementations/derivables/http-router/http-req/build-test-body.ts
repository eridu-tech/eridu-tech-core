/**
 * @module HttpRouter
 */

import { buildJsonTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-json-test-body.js";
import { buildMultipartFormDataTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-multipart-form-data-test-body.js";
import { buildUrlEncodedTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-url-encoded-test-body.js";

import type { TestReqBody } from "@/http-router/implementations/derivables/http-router/http-req/http-req.js";

/**
 * Builds the test request body for the given content type and sets the
 * matching content type header.
 *
 * @internal
 */
export function buildTestBody(
    finalHeaders: Headers,
    body: TestReqBody | undefined,
): any {
    let finalBody: any;
    if (body?.type === "application/json") {
        return buildJsonTestBody(finalHeaders, body);
    }
    if (body?.type === "application/x-www-form-urlencoded") {
        return buildUrlEncodedTestBody(finalHeaders, body);
    }
    if (body?.type === "multipart/form-data") {
        return buildMultipartFormDataTestBody(finalHeaders, body);
    }
    if (body?.type === "custom") {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        finalBody = body.data as any;
    }

    return finalBody;
}
