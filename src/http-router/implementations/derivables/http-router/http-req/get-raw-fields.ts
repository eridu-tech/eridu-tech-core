/**
 * @module HttpRouter
 */

import type { MultiStringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the text fields of the given form data, dropping uploaded files.
 *
 * @internal
 */
export function getRawFields(formData: FormData): MultiStringInputs {
    const result: MultiStringInputs = {};
    const keys = [...new Set(formData.keys())];
    for (const key of keys) {
        const values = formData.getAll(key);
        const strValues = values.filter((value) => typeof value === "string");
        const firstValue = strValues[0];
        if (strValues.length === 1 && firstValue !== undefined) {
            result[key] = firstValue;
        } else {
            result[key] = strValues;
        }
    }
    return result;
}
