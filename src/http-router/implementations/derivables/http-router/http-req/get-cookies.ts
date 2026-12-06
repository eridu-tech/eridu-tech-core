/**
 * @module HttpRouter
 */

import { deserializeCookies } from "@/http-router/implementations/derivables/http-router/http-req/deserialize-cookies.js";
import { validateSync } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CoercibleStringInputs,
    StringInputs,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the request cookies, validating them with the schema when one is
 * given.
 *
 * @internal
 */
export function getCookies(
    request: Request,
    schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
): CoercibleStringInputs {
    const cookies = deserializeCookies(request.headers.get("Cookie"));
    if (schema === undefined) {
        return cookies;
    }
    return validateSync(schema, cookies);
}
