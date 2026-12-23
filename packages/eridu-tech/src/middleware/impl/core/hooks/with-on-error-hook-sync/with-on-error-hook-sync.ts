/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Synchronous version of {@link OnErrorHook}.
 *
 * Receives the arguments and the error. For side effects only: the error is always
 * re-thrown.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 *
 * @see {@link withOnErrorSync | `withOnErrorSync`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type OnErrorHookSync<TParameters extends Array<unknown> = Array<unknown>> = Invocable<
    [args: TParameters, error: unknown],
    void
>;

/**
 * Synchronous version of {@link withOnError}.
 *
 * The hook runs when the wrapped function throws, then the original error is re-thrown
 * unchanged. Not called on success.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Synchronous hook invoked with the arguments and the error
 * @returns Middleware that applies the hook
 *
 * @see {@link OnErrorHookSync | `OnErrorHookSync`}
 * @see {@link withOnError | `withOnError`} — async variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withOnErrorSync<TParameters extends Array<unknown>, TReturn>(
    callback: OnErrorHookSync<TParameters>,
): MiddlewareFn<TParameters, TReturn> {
    return ({ next, args }) => {
        try {
            return next();
        } catch (error: unknown) {
            callInvocable(callback, args, error);
            throw error;
        }
    };
}
