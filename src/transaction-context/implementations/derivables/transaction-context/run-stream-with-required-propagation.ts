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
    TransactionHooksInput,
    TransactionSettings,
} from "@/transaction-context/contracts/_module-exports.js";
import type { ITransactionData } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";
import type { TransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type RunStreamWithRequiredPropagationSettings<TValue, TClient, TTransactionClient> = {
    iterable: AsyncIterable<TValue>;
    transactionConnection: Pick<
        ITransactionConnection<TClient, TTransactionClient>,
        "isInTransaction"
    >;
    adapter: ITransactionAdapter<TClient, TTransactionClient>;
    executionContext: IExecutionContext;
    token: ContextToken<ITransactionData<TTransactionClient>>;
    hooks: Pick<TransactionSettings, "afterStart" | "beforeStart">;
    registerHooks: InvocableFn<
        [hookName: keyof TransactionHooks, hooks?: TransactionHooksInput],
        Promise<void>
    >;
};

/**
 * @internal
 */
export class RunStreamWithRequiredPropagation<
    TClient,
    TTransactionClient,
    TValue,
> implements AsyncIterable<TValue> {
    // oxlint-disable-next-line no-unused-private-class-members -- Oxlint does not detect reads through yield*.
    readonly #iterable: AsyncIterable<TValue>;
    readonly #hooks: Pick<TransactionSettings, "afterStart" | "beforeStart">;
    readonly #transactionConnection: Pick<
        ITransactionConnection<TClient, TTransactionClient>,
        "isInTransaction"
    >;
    readonly #adapter: ITransactionAdapter<TClient, TTransactionClient>;
    readonly #executionContext: IExecutionContext;
    readonly #token: ContextToken<ITransactionData<TTransactionClient>>;
    readonly #registerHooks: InvocableFn<
        [hookName: keyof TransactionHooks, hooks?: TransactionHooksInput],
        Promise<void>
    >;

    constructor(
        settings: RunStreamWithRequiredPropagationSettings<TValue, TClient, TTransactionClient>,
    ) {
        const {
            iterable,
            hooks,
            transactionConnection,
            adapter,
            token,
            executionContext,
            registerHooks,
        } = settings;

        this.#iterable = iterable;
        this.#hooks = hooks;
        this.#transactionConnection = transactionConnection;
        this.#adapter = adapter;
        this.#executionContext = executionContext;
        this.#token = token;
        this.#registerHooks = registerHooks;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
        if (this.#transactionConnection.isInTransaction) {
            const result: unknown = yield* this.#iterable;
            return result;
        }

        await this.#registerHooks("beforeStart", this.#hooks.beforeStart);
        await this.#registerHooks("afterStart", this.#hooks.afterStart);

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
