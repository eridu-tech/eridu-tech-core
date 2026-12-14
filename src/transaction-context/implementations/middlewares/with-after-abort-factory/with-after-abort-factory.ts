/**
 * @module TransactionContext
 */

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type {
    TransactionHookSettings,
    ITransactionHooks,
} from "@/transaction-context/contracts/_module-exports.js";

/**
 * Minimal transaction hooks contract required by
 * {@link withAfterAbortFactory}.
 *
 * A narrowed form of `ITransactionHooks`: only `afterAbort` is required.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/middlewares"`
 * @group Middlewares
 */
export type AfterAbortTransactionHooks = Pick<ITransactionHooks, "afterAbort">;

/**
 * Creates a middleware factory that runs the wrapped function once the active
 * transaction aborts.
 *
 * The returned middleware delegates to `transactionContext.afterAbort()`, so `next` is
 * registered as an after-abort invocable instead of running immediately. When no
 * transaction is active, `next` runs immediately, unless
 * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `false`,
 * in which case it is discarded.
 *
 * @param transactionContext - The transaction hooks whose `afterAbort()` method runs the
 * wrapped function.
 * @returns A function that accepts {@link TransactionHookSettings} and returns a middleware
 * that runs `next` after the active transaction aborts.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/middlewares"`
 * @group Middlewares
 */
export function withAfterAbortFactory(
    transactionContext: AfterAbortTransactionHooks,
) {
    return <TParameters extends Array<unknown>>(
        settings: TransactionHookSettings = {},
    ): MiddlewareFn<TParameters, Promise<void>> => {
        return ({ next }) => {
            return transactionContext.afterAbort(next, settings);
        };
    };
}
