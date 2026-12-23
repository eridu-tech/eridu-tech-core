/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Called after the wrapped function succeeds.
 *
 * Receives the arguments and result. Return a value to replace the result, or
 * `void`/`undefined` to keep it. May be async. Not called when the function throws.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link withAfterHook | `withAfterHook`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type AfterHook<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
    // oxlint-disable-next-line @typescript-eslint/no-invalid-void-type
> = Invocable<[args: TParameters, result: TReturn], Promisable<TReturn | void>>;

/**
 * Middleware that runs an {@link AfterHook} after the wrapped function succeeds.
 *
 * The hook is awaited before the result is returned. If the wrapped function throws,
 * the hook is skipped and the error propagates.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Hook invoked with the arguments and result
 * @returns Middleware that applies the hook
 *
 * @see {@link AfterHook | `AfterHook`}
 * @see {@link withAfterHookSync | `withAfterHookSync`} — synchronous variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withAfterHook<TParameters extends Array<unknown>, TReturn>(
    callback: AfterHook<TParameters, NoInfer<TReturn>>,
): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
        const result = await next();

        const newResult = await callInvocable(callback, args, result);
        return newResult ?? result;
    };
}
