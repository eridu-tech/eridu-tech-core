/**
 * @module HttpRouter
 */

import type { TestReqMultipartFormDataBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";

/**
 * Builds a multipart form data test request body and sets the matching
 * content type header.
 *
 * String values are added as plain form fields, while `ArrayBuffer` values
 * are added as files named after their field.
 *
 * @internal
 */
export function buildMultipartFormDataTestBody(
    finalHeaders: Headers,
    body: TestReqMultipartFormDataBody,
): FormData {
    const formData = new FormData();
    for (const [key, value] of Object.entries(body.data)) {
        if (value === undefined) {
            continue;
        }
        if (Array.isArray(value)) {
            for (const item of value) {
                formData.append(key, toFormDataValue(key, item));
            }
        } else {
            formData.set(key, toFormDataValue(key, value));
        }
    }
    finalHeaders.delete("Content-Type");

    return formData;
}

/**
 * @internal
 */
function toFormDataValue(
    fieldName: string,
    value: string | ArrayBuffer,
): string | File {
    if (typeof value === "string") {
        return value;
    }
    return new File([value], fieldName);
}
