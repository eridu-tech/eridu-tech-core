/**
 * @module TransactionContext
 */

import { NeverPropagationError } from "@/transaction-context/contracts/_module-exports.js";

import type { ITransactionConnection } from "@/transaction-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class RunStreamWithNeverPropagation<
    TClient,
    TTransactionClient,
    TValue,
> implements AsyncIterable<TValue> {
    constructor(
        private readonly iterable: AsyncIterable<TValue>,
        private readonly transactionConnection: Pick<
            ITransactionConnection<TClient, TTransactionClient>,
            "isInTransaction"
        >,
    ) {}

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        if (this.transactionConnection.isInTransaction) {
            throw NeverPropagationError.create();
        }
        const result: unknown = yield* this.iterable;
        return result;
    }
}
