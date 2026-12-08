/**
 * @module HttpRouter
 */
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";

import type { HttpError } from "@/http-router/contracts/_module-exports.js";

/**
 * Converts an {@link HttpError} into a JSON response that carries the error
 * status, message, details, and headers.
 *
 * @internal
 */
export function httpErrorToRes(error: HttpError): Response {
    const response = HttpRes.json({
        name: error.name,
        status: error.status,
        message: error.message,
        details: error.details,
    }).setStatus(error.status);

    for (const [key, value] of Object.entries(error.headers)) {
        if (value !== undefined) {
            response.setHeader(key, value);
        }
    }

    return response.buildWebRes();
}
