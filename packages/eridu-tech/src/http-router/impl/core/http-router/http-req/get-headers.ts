/**
 * @module HttpRouter
 */

import { validateSync } from "@/utilities/impl/core/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CoercibleStringInputs,
    StringInputs,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the request headers, validating them with the schema when one is
 * given.
 *
 * @internal
 */
export function getHeaders(
    headers: Headers,
    schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
): CoercibleStringInputs {
    const headersObj = Object.fromEntries(headers);
    if (schema === undefined) {
        return headersObj;
    }
    return validateSync(schema, headersObj);
}
