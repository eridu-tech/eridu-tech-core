/**
 * @module HttpRouter
 */
import { HttpError } from "@/http-router/contracts/_module-exports.js";

import type { ValidationError } from "@/utilities/impl/core/_module-exports.js";

/**
 * Converts a {@link ValidationError} into a 400 {@link HttpError} carrying the
 * validation issues as details.
 *
 * @internal
 */
export function validationErrorToHttpError(error: ValidationError): HttpError {
    return HttpError.create({
        message: error.message,
        status: "400",
        details: error.issues,
    });
}
