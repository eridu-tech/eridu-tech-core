/**
 * @module HttpRouter
 */

import { getRawSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-search-params.js";
import { validateSync } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CoercibleMultiStringInputs,
    CoercibleStringInputs,
    MultiStringInputs,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the request search parameters, validating them with the schema when
 * one is given.
 *
 * @internal
 */
export function getSearchParams(
    request: Request,
    schema?: StandardSchemaV1<MultiStringInputs, CoercibleMultiStringInputs>,
): CoercibleStringInputs {
    const searchParams = getRawSearchParams(request);
    if (schema === undefined) {
        return searchParams;
    }
    return validateSync(schema, searchParams);
}
