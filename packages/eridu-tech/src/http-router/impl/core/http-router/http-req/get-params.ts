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
 * Reads the request path parameters, validating them with the schema when one
 * is given.
 *
 * @internal
 */
export function getParams(
    rawParamsData: StringInputs,
    schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
): CoercibleStringInputs {
    if (schema === undefined) {
        return rawParamsData;
    }
    return validateSync(schema, rawParamsData);
}
