/**
 * @module HttpRouter
 */

import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

import type { IHttpFileCollection } from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export type RawHttpFileCollections = Partial<
    Record<string, IHttpFileCollection>
>;

/**
 * Groups the uploaded files of the given form data into a file collection per
 * field.
 *
 * A collection is created for every form field; fields that hold no upload get
 * an empty collection.
 *
 * @internal
 */
export function getHttpFileCollections(
    formData: FormData,
): RawHttpFileCollections {
    const result: RawHttpFileCollections = {};
    const keys = [...new Set(formData.keys())];
    for (const key of keys) {
        const values = formData
            .getAll(key)
            .filter((item) => item instanceof File)
            .map((item) => {
                return new HttpFile(item);
            });

        result[key] = new HttpFileCollection(key, values);
    }
    return result;
}
