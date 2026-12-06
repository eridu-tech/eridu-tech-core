/**
 * @module HttpRouter
 */

import { validate } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * Reads the request body as JSON, validating it with the schema when one is
 * given.
 *
 * @internal
 */
export async function getJson(
    jsonData: unknown,
    schema?: StandardSchemaV1,
): Promise<unknown> {
    if (schema === undefined) {
        return jsonData;
    }
    return await validate(schema, jsonData);
}
