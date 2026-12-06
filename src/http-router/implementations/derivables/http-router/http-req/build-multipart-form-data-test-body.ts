/**
 * @module HttpRouter
 */

import type { TestReqMultipartFormDataBody } from "@/http-router/implementations/derivables/http-router/http-req/http-req.js";

/**
 * Builds a multipart form data test request body and sets the matching
 * content type header.
 *
 * @internal
 */
export function buildMultipartFormDataTestBody(
    finalHeaders: Headers,
    body: TestReqMultipartFormDataBody,
): FormData {
    const formData = new FormData();
    for (const [key, value] of Object.entries(body.data.fields ?? {})) {
        if (value === undefined) {
            continue;
        }
        formData.set(key, value);
    }
    for (const [key, fileData] of Object.entries(body.data.files ?? {})) {
        if (fileData === undefined) {
            continue;
        }
        if (Array.isArray(fileData)) {
            for (const arrayBuffer of fileData) {
                formData.append(key, new File([arrayBuffer], key));
            }
        } else {
            formData.set(key, new File([fileData], key));
        }
    }
    finalHeaders.set("Content-Type", "multipart/form-data");

    return formData;
}
