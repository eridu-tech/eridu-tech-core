/**
 * @module HttpRouter
 */
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { httpErrorToRes } from "@/http-router/implementations/derivables/http-router/http-router/http-error-to-res.js";
import { validationErrorToHttpError } from "@/http-router/implementations/derivables/http-router/http-router/validation-error-to-http-error.js";
import { ValidationError } from "@/utilities/_module-exports.js";

import type { WinterTcMiddlewareFn } from "@/http-router/contracts/_module-exports.js";

/**
 * Creates the WinterTC middleware that converts thrown errors into
 * responses.
 *
 * @internal
 */
export function handleErrors(): WinterTcMiddlewareFn {
    return async (req, next) => {
        try {
            return await next(req);
        } catch (error: unknown) {
            if (error instanceof HttpError) {
                return httpErrorToRes(error);
            }
            if (error instanceof ValidationError) {
                return httpErrorToRes(validationErrorToHttpError(error));
            }
            return HttpRes.text("Unexpected error occurred")
                .setStatus(500)
                .buildWebRes();
        }
    };
}
