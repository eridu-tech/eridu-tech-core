/**
 * @module Middleware
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Synchronous version of {@link AfterHook}.
 *
 * Receives the arguments and result. Return a value to replace the result, or
 * `void`/`undefined` to keep it. Not called when the function throws.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 *
 * @see {@link withAfterHookSync | `withAfterHookSync`}
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export type AfterHookSync<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
    // oxlint-disable-next-line @typescript-eslint/no-invalid-void-type
> = Invocable<[args: TParameters, result: TReturn], TReturn | void>;

/**
 * Synchronous version of {@link withAfterHook}.
 *
 * The hook runs after a successful call and can replace the result; on error it is
 * skipped and the error propagates.
 *
 * @typeParam TParameters - Argument tuple of the wrapped function
 * @typeParam TReturn - Return type of the wrapped function
 * @param callback - Synchronous hook invoked with the arguments and result
 * @returns Middleware that applies the hook
 *
 * @see {@link AfterHookSync | `AfterHookSync`}
 * @see {@link withAfterHook | `withAfterHook`} — async variant
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export function withAfterHookSync<TParameters extends Array<unknown>, TReturn>(
    callback: AfterHookSync<TParameters, NoInfer<TReturn>>,
): MiddlewareFn<TParameters, TReturn> {
    return ({ next, args }) => {
        const result = next();
        const newResult = callInvocable(callback, args, result);
        return newResult ?? result;
    };
}
