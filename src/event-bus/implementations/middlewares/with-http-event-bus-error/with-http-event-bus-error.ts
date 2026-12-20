/**
 * @module EventBus
 */
import { isEventBusError } from "@/event-bus/contracts/_module-exports.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";

import type { AllEventBusErrors } from "@/event-bus/contracts/_module-exports.js";
import type { HttpMiddlewareFn } from "@/http-router/contracts/_module-exports.js";

/**
 * Converts an event bus error into a 503 {@link HttpError}.
 *
 * @internal
 */
function toHttpError(eventBusError: AllEventBusErrors): HttpError {
    return HttpError.create({
        status: "503",
        message: "Event bus adapter failed",
        cause: eventBusError,
    });
}

/**
 * Creates an HTTP middleware that converts event bus errors into 503
 * {@link HttpError} responses.
 *
 * The original error is preserved as `cause`, and no identifiers are exposed.
 * Errors that are not event bus errors are rethrown untouched.
 *
 * @returns The HTTP middleware.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export function withHttpEventBusError(): HttpMiddlewareFn {
    return async ({ next }) => {
        try {
            return await next();
        } catch (error: unknown) {
            if (isEventBusError(error)) {
                throw toHttpError(error);
            }
            throw error;
        }
    };
}
