/**
 * @module TransactionContext
 */

import {
    withOnError,
    withPlugin,
} from "@/middleware/implementations/_module-exports.js";
import {
    AbortTransactionError,
    CommitTransactionError,
    StartTransactionError,
} from "@/transaction-context/contracts/_module-exports.js";

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type {
    ITransaction,
    ITransactionAdapter,
} from "@/transaction-context/contracts/_module-exports.js";

/**
 * @internal
 */
function withCatchTransactionErrors<TClient_>(): PluginFn<
    ITransaction<TClient_>
> {
    return ({ enhance, instance }) => {
        enhance(instance, "abort", [
            withOnError((_, error) => {
                throw AbortTransactionError.create(error);
            }),
        ]);
        enhance(instance, "commit", [
            withOnError((_, error) => {
                throw CommitTransactionError.create(error);
            }),
        ]);
    };
}

/**
 * @internal
 */
export function withCatchTransactionAdapterErrors<
    TClient_,
    TTransactionClient_ = TClient_,
>(): PluginFn<ITransactionAdapter<TClient_, TTransactionClient_>> {
    return ({ enhance, instance }) => {
        enhance(instance, "start", [
            withOnError((_, error) => {
                throw StartTransactionError.create(error);
            }),
            async ({ next }) => {
                const result = await next();
                if (result === null) {
                    return null;
                }
                return withPlugin(result, withCatchTransactionErrors());
            },
        ]);
    };
}
