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
    request: Request,
    schema?: StandardSchemaV1,
): Promise<unknown> {
    const json = await request.json();
    if (schema === undefined) {
        return json;
    }
    return await validate(schema, json);
}
