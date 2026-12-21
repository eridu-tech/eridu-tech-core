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
    // oxlint-disable-next-line no-unused-private-class-members -- Oxlint does not detect reads through yield*.
    readonly #iterable: AsyncIterable<TValue>;
    readonly #transactionConnection: Pick<
        ITransactionConnection<TClient, TTransactionClient>,
        "isInTransaction"
    >;

    constructor(
        iterable: AsyncIterable<TValue>,
        transactionConnection: Pick<
            ITransactionConnection<TClient, TTransactionClient>,
            "isInTransaction"
        >,
    ) {
        this.#iterable = iterable;
        this.#transactionConnection = transactionConnection;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        if (this.#transactionConnection.isInTransaction) {
            throw NeverPropagationError.create();
        }
        const result: unknown = yield* this.#iterable;
        return result;
    }
}
