/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Synchronous version of {@link BeforeHook}.
 *
 * Receives the arguments. Return a new argument tuple to replace them, or
 * `void`/`undefined` to keep the original.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 *
 * @see {@link withBeforeHookSync | `withBeforeHookSync`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type BeforeHookSync<TParameters extends Array<unknown> = Array<unknown>> =
    // oxlint-disable-next-line @typescript-eslint/no-invalid-void-type
    Invocable<[args: TParameters], TParameters | void>;

/**
 * Synchronous version of {@link withBeforeHook}.
 *
 * The hook runs before the wrapped function, which then receives the returned
 * arguments (or the original ones when the hook returns nothing).
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Synchronous hook invoked with the arguments
 * @returns Middleware that applies the hook
 *
 * @see {@link BeforeHookSync | `BeforeHookSync`}
 * @see {@link withBeforeHook | `withBeforeHook`} — async variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withBeforeHookSync<TParameters extends Array<unknown>, TReturn>(
    callback: BeforeHookSync<NoInfer<TParameters>>,
): MiddlewareFn<TParameters, TReturn> {
    return ({ next, args }) => {
        const newArgs = callInvocable(callback, args);
        return next(newArgs ?? args);
    };
}
