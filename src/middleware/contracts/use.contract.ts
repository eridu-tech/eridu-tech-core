/**
 * @module Middleware
 */

import type {
    InvocableFn,
    IInvocableObject,
    OneOrMore,
    Invocable,
} from "@/utilities/_module-exports.js";

/**
 * Continues the chain to the next middleware, or to the wrapped function for the last one.
 *
 * Accepts optional replacement arguments, so each middleware can change what runs next.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link MiddlewareArgs | `MiddlewareArgs`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type NextFn<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = InvocableFn<[args?: TParameters], TReturn>;

/**
 * Values available to every middleware.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link NextFn | `NextFn`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type MiddlewareArgs<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = {
    /** Arguments passed to the wrapped function. */
    args: TParameters;

    /** Runs the next middleware, or the wrapped function. */
    next: NextFn<TParameters, TReturn>;

    /** Name of the wrapped function. */
    name: string;
};

/**
 * Object-form middleware: an `invoke` method plus an optional execution priority.
 *
 * Lower `priority` runs first; defaults to `0`.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link Middleware | `Middleware`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type IMiddlewareObject<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = IInvocableObject<[args: MiddlewareArgs<TParameters, TReturn>], TReturn> & {
    /** Execution priority. Lower values execute first. Defaults to 0. */
    priority?: number;
};

/**
 * Function-form middleware.
 *
 * Receives {@link MiddlewareArgs | `MiddlewareArgs`} and returns the result of the chain.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type MiddlewareFn<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = InvocableFn<[args: MiddlewareArgs<TParameters, TReturn>], TReturn>;

/**
 * Types a middleware function and returns it unchanged.
 *
 * Lets TypeScript infer `TParameters` and `TReturn` from the handler instead of
 * requiring explicit generics.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param middleware - Handler conforming to {@link MiddlewareFn}
 * @returns The same handler, typed as {@link MiddlewareFn}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export function defineMiddleware<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
>(
    middleware: MiddlewareFn<TParameters, TReturn>,
): MiddlewareFn<TParameters, TReturn> {
    return middleware;
}

/**
 * A middleware, either a function ({@link MiddlewareFn}) or an object ({@link IMiddlewareObject}).
 *
 * Middleware runs in priority order (lower first) and can change the arguments passed
 * to `next`, skip the rest of the chain, or replace the returned value.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link MiddlewareArgs | `MiddlewareArgs`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type Middleware<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> =
    | MiddlewareFn<TParameters, TReturn>
    | IMiddlewareObject<TParameters, TReturn>;

/**
 * Wraps an invocable with a middleware chain.
 *
 * Returns a new function that runs all middleware in priority order before
 * delegating to the original invocable; the original is left untouched.
 *
 * @typeParam TParameters - Argument tuple of the wrapped invocable
 * @typeParam TReturn - Return type of the wrapped invocable
 *
 * @param invocable - Function or object to wrap
 * @param middlewares - One or more middleware, executed in priority order
 *
 * @returns A new function applying the middleware chain
 *
 * @see {@link Middleware | `Middleware`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type Use = <TParameters extends Array<unknown>, TReturn>(
    invocable: Invocable<TParameters, TReturn>,
    middlewares: OneOrMore<Middleware<TParameters, TReturn>>,
) => InvocableFn<TParameters, TReturn>;
