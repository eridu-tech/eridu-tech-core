/**
 * @module HttpRouter
 */

import { getRawFields } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-fields.js";
import { validateSync } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CoercibleMultiStringInputs,
    MultiStringInputs,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Reads the text fields of the given form data, validating them with the
 * schema when one is given.
 *
 * @internal
 */
export function getFields(
    formData: FormData,
    schema?: StandardSchemaV1<MultiStringInputs, CoercibleMultiStringInputs>,
): CoercibleMultiStringInputs {
    const fields = getRawFields(formData);
    if (schema == undefined) {
        return fields;
    }
    return validateSync(schema, fields);
}
