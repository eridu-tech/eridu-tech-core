/**
 * @module HttpRouter
 */

import type { RawHttpFileCollections } from "@/http-router/implementations/derivables/http-router/http-req/get-http-file-collections.js";
import type { ResolvedFileInputs } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-inputs.js";

/**
 * Returns an error message for every field that has uploaded files but is not
 * declared in the resolved file inputs.
 *
 * Text fields of the form data are not reported, because their file
 * collections are empty.
 *
 * @internal
 */
export function getUndeclaredFileResults(
    resolvedFileInputs: ResolvedFileInputs,
    fileCollections: RawHttpFileCollections,
): Partial<Record<string, string>> {
    const results: Partial<Record<string, string>> = {};
    for (const field in fileCollections) {
        if (field in resolvedFileInputs) {
            continue;
        }
        const fileCollection = fileCollections[field];
        if (fileCollection === undefined || fileCollection.isEmpty()) {
            continue;
        }
        results[field] = `File field "${field}" is not declared.`;
    }
    return results;
}
