/**
 * @module TransactionContext
 */

import type { ITransactionConnection } from "@/transaction-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class RunStreamWithMandatoryPropagation<
    TClient,
    TTransactionClient,
    TValue,
> implements AsyncIterable<TValue> {
    constructor(
        private readonly iterable: AsyncIterable<TValue>,
        private readonly transactionConnection: Pick<
            ITransactionConnection<TClient, TTransactionClient>,
            "getTransactionOrFail"
        >,
    ) {}

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        this.transactionConnection.getTransactionOrFail();
        const result: unknown = yield* this.iterable;
        return result;
    }
}
