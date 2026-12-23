/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Called before the wrapped function executes.
 *
 * Receives the arguments. Return a new argument tuple to replace them, or
 * `void`/`undefined` to keep the original. May be async.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 *
 * @see {@link withBeforeHook | `withBeforeHook`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type BeforeHook<TParameters extends Array<unknown> = Array<unknown>> =
    // oxlint-disable-next-line @typescript-eslint/no-invalid-void-type
    Invocable<[args: TParameters], Promisable<TParameters | void>>;

/**
 * Middleware that runs a {@link BeforeHook} before the wrapped function.
 *
 * The hook is awaited, and its returned arguments (when any) are passed to the wrapped
 * function instead of the original ones.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Hook invoked with the arguments before execution
 * @returns Middleware that applies the hook
 *
 * @see {@link BeforeHook | `BeforeHook`}
 * @see {@link withBeforeHookSync | `withBeforeHookSync`} — synchronous variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withBeforeHook<TParameters extends Array<unknown>, TReturn>(
    callback: BeforeHook<NoInfer<TParameters>>,
): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
        const newArgs = await callInvocable(callback, args);
        return next(newArgs ?? args);
    };
}
