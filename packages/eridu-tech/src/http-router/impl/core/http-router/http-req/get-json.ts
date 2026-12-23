/**
 * @module HttpRouter
 */

import { validate } from "@/utilities/impl/core/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * Reads the request body as JSON, validating it with the schema when one is
 * given.
 *
 * @internal
 */
export async function getJson<TJSon = unknown>(
    jsonData: unknown,
    schema?: StandardSchemaV1<unknown, TJSon>,
): Promise<TJSon> {
    if (schema === undefined) {
        return jsonData as TJSon;
    }
    return await validate(schema, jsonData);
}
