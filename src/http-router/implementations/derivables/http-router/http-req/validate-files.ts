/**
 * @module HttpRouter
 */

import { ValidationFileHttpError } from "@/http-router/contracts/_module-exports.js";
import { getUndeclaredFileResults } from "@/http-router/implementations/derivables/http-router/http-req/get-undeclared-file-results.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type { RawHttpFileCollections } from "@/http-router/implementations/derivables/http-router/http-req/get-http-file-collections.js";
import type { ResolvedFileInputs } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-inputs.js";

/**
 * Validates the uploaded file collections against the resolved file inputs and
 * throws a {@link ValidationFileHttpError} when any field fails or when a file
 * was uploaded to a field that is not declared.
 *
 * @internal
 */
export function validateFiles(
    resolvedFileInputs: ResolvedFileInputs,
    fileCollections: RawHttpFileCollections,
): void {
    const results: Partial<Record<string, string>> = {
        ...getUndeclaredFileResults(resolvedFileInputs, fileCollections),
    };
    for (const field in resolvedFileInputs) {
        const fileInput = resolvedFileInputs[field];
        if (fileInput === undefined) {
            continue;
        }
        const fileCollection = fileCollections[field] ?? null;

        const result = callInvocable(fileInput, fileCollection);
        if (result !== null) {
            results[field] = result;
        }
    }
    if (Object.keys(results).length > 0) {
        throw ValidationFileHttpError.create(results);
    }
}
