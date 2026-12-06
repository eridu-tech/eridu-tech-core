/**
 * @module HttpRouter
 */

/**
 * Reads every value of every field in the given form data.
 *
 * @internal
 */
export function getFormDataValues(
    formData: FormData,
): Partial<Record<string, Array<string | File>>> {
    const result: Partial<Record<string, Array<string | File>>> = {};
    const keys = [...new Set(formData.keys())];
    for (const key of keys) {
        result[key] = formData.getAll(key);
    }
    return result;
}
