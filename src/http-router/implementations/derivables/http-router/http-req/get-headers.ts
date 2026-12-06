/**
 * @module HttpRouter
 */

import { validateSync } from "@/utilities/_module-exports.js";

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
    request: Request,
    schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
): CoercibleStringInputs {
    const headersObj = Object.fromEntries(request.headers);
    if (schema === undefined) {
        return headersObj;
    }
    return validateSync(schema, headersObj);
}
