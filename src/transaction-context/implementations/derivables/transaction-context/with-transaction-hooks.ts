/**
 * @module TransactionContext
 */

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { callInvocable } from "@/utilities/functions/_module.js";

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type {
    ITransaction,
    ITransactionAdapter,
} from "@/transaction-context/contracts/_module-exports.js";
import type { AsyncLazy, InvocableFn } from "@/utilities/functions/_module.js";

/**
 * @internal
 */
export type TransactionHooks = {
    beforeStart: Array<AsyncLazy<void>>;
    afterStart: Array<AsyncLazy<void>>;
    beforeCommit: Array<AsyncLazy<void>>;
    afterCommit: Array<AsyncLazy<void>>;
    beforeAbort: Array<AsyncLazy<void>>;
    afterAbort: Array<AsyncLazy<void>>;
};

/**
 * @internal
 */
export type GetTransactionHooks = InvocableFn<[], TransactionHooks>;

/**
 * @internal
 */
async function runHooks(
    getHooks: GetTransactionHooks,
    abra: keyof TransactionHooks,
): Promise<void> {
    for (const hook of getHooks()[abra]) {
        await callInvocable(hook);
    }
}

/**
 * @internal
 */
function withTransactionHooks<TClient_>(
    getHooks: GetTransactionHooks,
): PluginFn<ITransaction<TClient_>> {
    return ({ enhance, instance }) => {
        enhance(instance, "abort", [
            async ({ next }) => {
                await runHooks(getHooks, "beforeAbort");
                await next();
                await runHooks(getHooks, "afterAbort");
            },
        ]);
        enhance(instance, "commit", [
            async ({ next }) => {
                await runHooks(getHooks, "beforeCommit");
                await next();
                await runHooks(getHooks, "afterCommit");
            },
        ]);
    };
}

/**
 * @internal
 */
export function withTransactionHooksAdapter<
    TClient_,
    TTransactionClient_ = TClient_,
>(
    getHooks: GetTransactionHooks,
): PluginFn<ITransactionAdapter<TClient_, TTransactionClient_>> {
    return ({ enhance, instance }) => {
        enhance(instance, "start", [
            async ({ next }) => {
                await runHooks(getHooks, "beforeStart");
                const result = await next();
                if (result === null) {
                    return null;
                }
                await runHooks(getHooks, "afterStart");
                return withPlugin(result, withTransactionHooks(getHooks));
            },
        ]);
    };
}
