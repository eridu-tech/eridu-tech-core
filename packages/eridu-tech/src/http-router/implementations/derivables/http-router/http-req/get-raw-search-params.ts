/**
 * @module HttpRouter
 */

import type { MultiStringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the search parameters of a request, keeping repeated keys as arrays.
 *
 * @internal
 */
export function getRawSearchParams(url: string): MultiStringInputs {
    const result: MultiStringInputs = {};
    const searchParams = new URL(url).searchParams;
    const keys = [...new Set(searchParams.keys())];
    for (const key of keys) {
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
