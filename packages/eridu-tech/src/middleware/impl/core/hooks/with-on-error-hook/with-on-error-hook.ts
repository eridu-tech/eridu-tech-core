/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Called when the wrapped function throws.
 *
 * Receives the arguments and the error. For side effects only: the error is always
 * re-thrown. May be async.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 *
 * @see {@link withOnError | `withOnError`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type OnErrorHook<TParameters extends Array<unknown> = Array<unknown>> = Invocable<
    [args: TParameters, error: unknown],
    Promisable<void>
>;

/**
 * Middleware that runs an {@link OnErrorHook} when the wrapped function throws.
 *
 * The hook is awaited, then the original error is re-thrown unchanged. Not called on success.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Hook invoked with the arguments and the error
 * @returns Middleware that applies the hook
 *
 * @see {@link OnErrorHook | `OnErrorHook`}
 * @see {@link withOnErrorSync | `withOnErrorSync`} — synchronous variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withOnError<TParameters extends Array<unknown>, TReturn>(
    callback: OnErrorHook<TParameters>,
): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
        try {
            return await next();
        } catch (error: unknown) {
            await callInvocable(callback, args, error);
            throw error;
        }
    };
}
