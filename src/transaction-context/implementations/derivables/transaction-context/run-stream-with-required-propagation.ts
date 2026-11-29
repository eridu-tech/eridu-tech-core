/**
 * @module TransactionContext
 */

import { CommitTransactionError } from "@/transaction-context/contracts/_module-exports.js";

import type {
    ContextToken,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    ITransactionAdapter,
    ITransactionConnection,
} from "@/transaction-context/contracts/_module-exports.js";
import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";

/**
 * @internal
 */
export class RunStreamWithRequiredPropagation<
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
        private readonly adapter: ITransactionAdapter<
            TClient,
            TTransactionClient
        >,
        private readonly executionContext: IExecutionContext,
        private readonly token: ContextToken<
            ITransactionData<TTransactionClient>
        >,
    ) {}

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        if (this.transactionConnection.isInTransaction) {
            const result: unknown = yield* this.iterable;
            return result;
        }
        const trx = await this.adapter.start();
        if (trx === null) {
            const result: unknown = yield* this.iterable;
            return result;
        }

        try {
            this.executionContext.add(this.token, {
                client: trx.client,
                afterCommit: [],
            });
            const result: unknown = yield* this.iterable;

            await trx.commit();

            return result;
        } catch (error: unknown) {
            if (error instanceof CommitTransactionError) {
                throw error;
            }

            await trx.abort();

            throw error;
        }
    }
}
