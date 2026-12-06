/**
 * @module HttpRouter
 */

import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

import type { RawFormData } from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the given form data as raw values, wrapping uploaded files in
 * {@link HttpFile} instances.
 *
 * @internal
 */
export function getRawFormData(formData: FormData): RawFormData {
    const result: RawFormData = {};
    const keys = [...new Set(formData.keys())];
    for (const key of keys) {
        const values = formData.getAll(key);
        const rawFormValues = values.map((value) => {
            if (value instanceof File) {
                return new HttpFile(value);
            }
            return value;
        });
        const firstValue = rawFormValues[0];
        if (rawFormValues.length === 1 && firstValue !== undefined) {
            result[key] = firstValue;
        } else {
            result[key] = rawFormValues;
        }
    }
    return result;
}
