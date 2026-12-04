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
    readonly #iterable: AsyncIterable<TValue>;
    readonly #transactionConnection: Pick<
        ITransactionConnection<TClient, TTransactionClient>,
        "isInTransaction"
    >;
    readonly #adapter: ITransactionAdapter<TClient, TTransactionClient>;
    readonly #executionContext: IExecutionContext;
    readonly #token: ContextToken<ITransactionData<TTransactionClient>>;

    constructor(
        iterable: AsyncIterable<TValue>,
        transactionConnection: Pick<
            ITransactionConnection<TClient, TTransactionClient>,
            "isInTransaction"
        >,
        adapter: ITransactionAdapter<TClient, TTransactionClient>,
        executionContext: IExecutionContext,
        token: ContextToken<ITransactionData<TTransactionClient>>,
    ) {
        this.#iterable = iterable;
        this.#transactionConnection = transactionConnection;
        this.#adapter = adapter;
        this.#executionContext = executionContext;
        this.#token = token;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        if (this.#transactionConnection.isInTransaction) {
            const result: unknown = yield* this.#iterable;
            return result;
        }
        const trx = await this.#adapter.start();
        if (trx === null) {
            const result: unknown = yield* this.#iterable;
            return result;
        }

        let settled = false;
        try {
            this.#executionContext.add(this.#token, {
                client: trx.client,
                beforeStart: [],
                afterStart: [],
                beforeCommit: [],
                afterCommit: [],
                beforeAbort: [],
                afterAbort: [],
            });
            const result: unknown = yield* this.#iterable;

            settled = true;
            await trx.commit();

            return result;
        } catch (error: unknown) {
            settled = true;
            if (error instanceof CommitTransactionError) {
                throw error;
            }

            await trx.abort();

            throw error;
        } finally {
            if (!settled) {
                await trx.commit();
            }
        }
    }
}
