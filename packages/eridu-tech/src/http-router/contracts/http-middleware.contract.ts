/**
 * @module HttpRouter
 */

import type { HttpHandlerArgs } from "@/http-router/contracts/http-handler.contract.js";
import type { IHttpRes } from "@/http-router/contracts/http-res.contract.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { IInvocableObject, InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * The next function in the middleware chain.
 * Calling it passes control to the next middleware or the final handler.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type HttpNextFn = InvocableFn<[], Promisable<IHttpRes>>;

/**
 * The arguments passed to a middleware function or object.
 * Extends {@link HttpHandlerArgs} with a `next` function.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type HttpMiddlewareArgs = HttpHandlerArgs & {
    /**
     * The next function in the middleware chain.
     */
    next: HttpNextFn;
};

/**
 * An invocable object that acts as HTTP middleware.
 * Receives {@link HttpMiddlewareArgs} (request and next) and returns a
 * response.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpMiddlewareObject = IInvocableObject<
    [args: HttpMiddlewareArgs],
    Promisable<IHttpRes>
>;

/**
 * A function that acts as HTTP middleware.
 * Receives {@link HttpMiddlewareArgs} (request and next) and returns a
 * response.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type HttpMiddlewareFn = InvocableFn<[args: HttpMiddlewareArgs], Promisable<IHttpRes>>;

/**
 * A union of all middleware forms: a function or an invocable object.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type HttpMiddleware = HttpMiddlewareFn | IHttpMiddlewareObject;

/**
 * A helper function that types a {@link HttpMiddleware} definition.
 *
 * It returns the given middleware unchanged; use it to type-check inline
 * handler forms against {@link HttpMiddleware} without annotating them
 * manually.
 *
 * @param middleware - The middleware implementation.
 * @returns The same middleware implementation.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export function defineHttpMiddleware(middleware: HttpMiddleware): HttpMiddleware {
    return middleware;
}
