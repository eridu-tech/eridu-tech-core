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
 * {@link withBeforeAbortFactory}.
 *
 * A narrowed form of `ITransactionHooks`: only `beforeAbort` is required.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/middlewares"`
 * @group Middlewares
 */
export type BeforeAbortTransactionHooks = Pick<
    ITransactionHooks,
    "beforeAbort"
>;

/**
 * Creates a middleware factory that runs the wrapped function before the active
 * transaction aborts.
 *
 * The returned middleware delegates to `transactionContext.beforeAbort()`, so `next` is
 * registered as a before-abort invocable instead of running immediately. When no
 * transaction is active, `next` runs immediately, unless
 * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `false`,
 * in which case it is discarded.
 *
 * @param transactionContext - The transaction hooks whose `beforeAbort()` method runs the
 * wrapped function.
 * @returns A function that accepts {@link TransactionHookSettings} and returns a middleware
 * that runs `next` before the active transaction aborts.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/middlewares"`
 * @group Middlewares
 */
export function withBeforeAbortFactory(
    transactionContext: BeforeAbortTransactionHooks,
) {
    return <TParameters extends Array<unknown>>(
        settings: TransactionHookSettings = {},
    ): MiddlewareFn<TParameters, Promise<void>> => {
        return ({ next }) => {
            return transactionContext.beforeAbort(next, settings);
        };
    };
}
