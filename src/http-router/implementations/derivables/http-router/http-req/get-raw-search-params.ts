/**
 * @module HttpRouter
 */

import type { MultiStringInputs } from "@/http-router/contracts/_module-exports.js";
import type { OneOrArray } from "@/utilities/_module-exports.js";

/**
 * Reads the search parameters of a request, keeping repeated keys as arrays.
 *
 * @internal
 */
export function getRawSearchParams(request: Request): MultiStringInputs {
    const result: Record<string, OneOrArray<string>> = {};
    const searchParams = new URL(request.url).searchParams;
    for (const key of new Set(searchParams.keys())) {
        const values = searchParams.getAll(key);
        const firstValue = values[0];
        if (values.length === 1 && firstValue !== undefined) {
            result[key] = firstValue;
        } else {
            result[key] = values;
        }
    }
    return result;
}
