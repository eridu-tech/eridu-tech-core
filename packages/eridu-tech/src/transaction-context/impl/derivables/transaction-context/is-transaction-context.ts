/**
 * @module TransactionContext
 */

import type {
    ITransactionContext,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";

/**
 * @internal
 */
export function isTransactionContext<TClient, TTransactionClient = TClient>(
    transactionAware: TransactionAware<TClient, TTransactionClient>,
): transactionAware is ITransactionContext<TClient, TTransactionClient> {
    return (
        typeof transactionAware === "object" &&
        transactionAware !== null &&
        "client" in transactionAware &&
        "isInTransaction" in transactionAware &&
        "transaction" in transactionAware &&
        "current" in transactionAware &&
        "getTransactionOrFail" in transactionAware &&
        "run" in transactionAware
    );
}
