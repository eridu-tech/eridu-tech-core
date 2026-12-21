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
    // oxlint-disable-next-line no-unused-private-class-members -- Oxlint does not detect reads through yield*.
    readonly #iterable: AsyncIterable<TValue>;
    readonly #transactionConnection: Pick<
        ITransactionConnection<TClient, TTransactionClient>,
        "getTransactionOrFail"
    >;

    constructor(
        iterable: AsyncIterable<TValue>,
        transactionConnection: Pick<
            ITransactionConnection<TClient, TTransactionClient>,
            "getTransactionOrFail"
        >,
    ) {
        this.#iterable = iterable;
        this.#transactionConnection = transactionConnection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        this.#transactionConnection.getTransactionOrFail();
        const result: unknown = yield* this.#iterable;
        return result;
    }
}
