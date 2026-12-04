/**
 * @module TransactionContext
 */

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import {
    CommitTransactionError,
    MandatoryPropagationError,
    NeverPropagationError,
    TRANSACTION_PROPAGATION,
} from "@/transaction-context/contracts/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";
import { RunStreamWithMandatoryPropagation } from "@/transaction-context/implementations/derivables/transaction-context/run-stream-with-mandatory-propagation.js";
import { RunStreamWithNeverPropagation } from "@/transaction-context/implementations/derivables/transaction-context/run-stream-with-never-propagation.js";
import { RunStreamWithRequiredPropagation } from "@/transaction-context/implementations/derivables/transaction-context/run-stream-with-required-propagation.js";
import { withCatchTransactionAdapterErrors } from "@/transaction-context/implementations/derivables/transaction-context/with-catch-transaction-adapter-errors.js";
import { withTransactionHooksAdapter } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";
import {
    callInvocable,
    getConstructorName,
    isInvocable,
    OnStreamLifeCycle,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type {
    ContextToken,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    TransactionHookSettings,
    ITransactionAdapter,
    ITransactionContext,
    TransactionPropagation,
    TransactionRunSettings,
    TransactionStreamSettings,
    ITransactionHookObject,
    TransactionHooksInput,
} from "@/transaction-context/contracts/_module-exports.js";
import type { TransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * Configuration for the `TransactionContext` derivable.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type ITransactionContextSettings<
    TClient = unknown,
    TTransactionClient = TClient,
> = {
    /**
     * The context token under which the active transaction-scoped client is
     * stored in the execution context.
     */
    token?: ContextToken<ITransactionData<TTransactionClient>>;

    /**
     * The adapter used to start transactions for the underlying client.
     */
    adapter: ITransactionAdapter<TClient, TTransactionClient>;

    /**
     * The execution context used to track the active transaction across scopes.
     */
    executionContext: IExecutionContext;
};

/**
 * @internal
 */
export type ITransactionData<TTransactionClient = unknown> =
    TransactionHooks & {
        client: TTransactionClient;
    };

/**
 * A derivable {@link ITransactionContext} that runs invocables inside transaction scopes.
 *
 * When `run()` is invoked while no transaction is active, a new transaction is started
 * through the configured {@link ITransactionContextSettings.adapter | adapter}, its
 * transaction-scoped client is stored in the execution context under the configured
 * token, and the transaction is committed after the invocable succeeds. Nested `run()`
 * calls reuse the already active transaction instead of starting a new one.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export class TransactionContext<
    TClient = unknown,
    TTransactionClient = TClient,
> implements ITransactionContext<TClient, TTransactionClient> {
    readonly #token: ContextToken<ITransactionData<TTransactionClient>>;
    readonly #adapter: ITransactionAdapter<TClient, TTransactionClient>;
    readonly #executionContext: IExecutionContext;

    /**
     * Creates an {@link ITransactionContext} that never uses transactions.
     *
     * Backed by {@link NoOpTransactionAdapter | `NoOpTransactionAdapter`} and
     * {@link NoOpExecutionContextAdapter | `NoOpExecutionContextAdapter`}, so:
     * - `run()` invokes its invocable directly.
     * - `isInTransaction` is always `false`, `transaction` is always `null` and `current`
     *   is always the base client.
     * - `getTransactionOrFail()` always throws
     *   {@link MandatoryPropagationError | `MandatoryPropagationError`}.
     * - `afterCommit()` invocables run immediately; when `runIfNoTransaction` is `false`
     *   they never run, because there is no transaction that can commit.
     *
     * Useful when transactions are not needed or not supported.
     *
     * @typeParam TClient_ - The type of the base (non-transactional) client.
     * @typeParam TTransactionClient_ - The type of the transaction-scoped client. Defaults to `TClient_`.
     * @param client - The base client exposed by the created context.
     * @returns A non-transactional {@link ITransactionContext} wrapping `client`.
     *
     * @see {@link TransactionContext | `TransactionContext`}
     */
    static noOp<TClient_, TTransactionClient_ = TClient_>(
        client: TClient_,
    ): ITransactionContext<TClient_, TTransactionClient_> {
        return new TransactionContext<TClient_, TTransactionClient_>({
            token: contextToken(""),
            adapter: new NoOpTransactionAdapter<TClient_, TTransactionClient_>(
                client,
            ),
            executionContext: new ExecutionContext(
                new NoOpExecutionContextAdapter(),
            ),
        });
    }

    getHooks = (): TransactionHooks => {
        const hooks = this.#executionContext.get(this.#token);

        return (
            hooks ?? {
                beforeStart: [],
                afterStart: [],
                beforeCommit: [],
                afterCommit: [],
                beforeAbort: [],
                afterAbort: [],
            }
        );
    };

    constructor(
        settings: ITransactionContextSettings<TClient, TTransactionClient>,
    ) {
        const {
            adapter,
            token = contextToken(
                `TransactionContext.${getConstructorName(adapter)}`,
            ),
            executionContext,
        } = settings;
        this.#token = token;

        this.#adapter = withPlugin(adapter, [
            withCatchTransactionAdapterErrors(),
            withTransactionHooksAdapter(this.getHooks),
        ]);
        this.#executionContext = executionContext;
    }

    get client(): TClient {
        return this.#adapter.client;
    }

    get isInTransaction(): boolean {
        return this.transaction !== null;
    }

    get transaction(): TTransactionClient | null {
        return this.#executionContext.get(this.#token)?.client ?? null;
    }

    get current(): TClient | TTransactionClient {
        const trx = this.transaction;
        if (trx === null) {
            return this.client;
        }
        return trx;
    }

    getTransactionOrFail(): TTransactionClient {
        const trx = this.transaction;
        if (trx === null) {
            throw MandatoryPropagationError.create();
        }
        return trx;
    }

    async #registerHook(
        hookName: keyof TransactionHooks,
        asyncInvocable: AsyncLazy<void>,
        settings: TransactionHookSettings = {},
    ): Promise<void> {
        const { runIfNoTransaction = true } = settings;
        const transactionData = this.#executionContext.get(this.#token);
        if (transactionData === null && runIfNoTransaction) {
            await callInvocable(asyncInvocable);
        }
        if (transactionData === null) {
            return;
        }
        transactionData[hookName].push(asyncInvocable);
    }

    beforeStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("beforeStart", asyncInvocable, settings);
    }

    afterStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("afterStart", asyncInvocable, settings);
    }

    beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("beforeCommit", asyncInvocable, settings);
    }

    afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("afterCommit", asyncInvocable, settings);
    }

    beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("beforeAbort", asyncInvocable, settings);
    }

    afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#registerHook("afterAbort", asyncInvocable, settings);
    }

    #runWithRequiredPropagation<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#executionContext.run(async () => {
            if (this.isInTransaction) {
                return await callInvocable(asyncInvocable);
            }
            const trx = await this.#adapter.start();
            if (trx === null) {
                return await callInvocable(asyncInvocable);
            }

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
                const result = await callInvocable(asyncInvocable);

                await trx.commit();

                return result;
            } catch (error: unknown) {
                if (error instanceof CommitTransactionError) {
                    throw error;
                }

                await trx.abort();

                throw error;
            }
        });
    }

    async #runWithSupportsPropagation<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return callInvocable(asyncInvocable);
    }

    #runWithMandatoryPropagation<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#executionContext.run(async () => {
            this.getTransactionOrFail();
            return callInvocable(asyncInvocable);
        });
    }

    #runWithNeverPropagation<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#executionContext.run(async () => {
            if (this.isInTransaction) {
                throw NeverPropagationError.create();
            }
            return callInvocable(asyncInvocable);
        });
    }

    #internalRun<TValue = void>(
        propagation: TransactionPropagation = TRANSACTION_PROPAGATION.REQUIRED,
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        if (propagation === TRANSACTION_PROPAGATION.MANDATORY) {
            return this.#runWithMandatoryPropagation(asyncInvocable);
        } else if (propagation === TRANSACTION_PROPAGATION.NEVER) {
            return this.#runWithNeverPropagation(asyncInvocable);
        } else if (propagation === TRANSACTION_PROPAGATION.REQUIRED) {
            return this.#runWithRequiredPropagation(asyncInvocable);
        }
        return this.#runWithSupportsPropagation(asyncInvocable);
    }

    static #resolveHooks(
        hooks: TransactionHooksInput,
    ): Array<ITransactionHookObject> {
        return resolveOneOrMore(hooks).map<ITransactionHookObject>((item) => {
            if (isInvocable(item)) {
                return {
                    hook: item,
                    runIfNoTransaction: true,
                };
            }
            return item;
        });
    }

    async #registerHooks(
        hookName: keyof TransactionHooks,
        hooks: TransactionHooksInput = [],
    ): Promise<void> {
        for (const {
            hook,
            runIfNoTransaction,
        } of TransactionContext.#resolveHooks(hooks)) {
            await this.#registerHook(hookName, hook, {
                runIfNoTransaction,
            });
        }
    }

    async run<TValue = void>(
        settings: TransactionRunSettings<TValue>,
    ): Promise<TValue> {
        const {
            scope,
            propagation,
            beforeStart,
            afterStart,
            beforeCommit,
            afterCommit,
            beforeAbort,
            afterAbort,
        } = settings;

        await this.#registerHooks("beforeStart", beforeStart);
        await this.#registerHooks("afterStart", afterStart);

        await this.#registerHooks("beforeCommit", beforeCommit);
        await this.#registerHooks("afterCommit", afterCommit);

        await this.#registerHooks("beforeAbort", beforeAbort);
        await this.#registerHooks("afterAbort", afterAbort);

        return this.#internalRun(propagation, async () => {
            return callInvocable(scope);
        });
    }

    #runStreamWithRequiredPropagation<TValue>(
        iterable: AsyncIterable<TValue>,
    ): AsyncIterable<TValue> {
        return new RunStreamWithRequiredPropagation(
            iterable,
            this,
            this.#adapter,
            this.#executionContext,
            this.#token,
        );
    }

    #runStreamWithSupportsPropagation<TValue>(
        iterable: AsyncIterable<TValue>,
    ): AsyncIterable<TValue> {
        return iterable;
    }

    #runStreamWithMandatoryPropagation<TValue>(
        iterable: AsyncIterable<TValue>,
    ): AsyncIterable<TValue> {
        return new RunStreamWithMandatoryPropagation(iterable, this);
    }

    #runStreamWithNeverPropagation<TValue>(
        iterable: AsyncIterable<TValue>,
    ): AsyncIterable<TValue> {
        return new RunStreamWithNeverPropagation(iterable, this);
    }

    #internalRunStream<TValue>(
        propagation: TransactionPropagation = TRANSACTION_PROPAGATION.REQUIRED,
        iterable: AsyncIterable<TValue>,
    ): AsyncIterable<TValue> {
        if (propagation === TRANSACTION_PROPAGATION.MANDATORY) {
            return this.#runStreamWithMandatoryPropagation(iterable);
        } else if (propagation === TRANSACTION_PROPAGATION.NEVER) {
            return this.#runStreamWithNeverPropagation(iterable);
        } else if (propagation === TRANSACTION_PROPAGATION.REQUIRED) {
            return this.#runStreamWithRequiredPropagation(iterable);
        }
        return this.#runStreamWithSupportsPropagation(iterable);
    }

    runStream<TValue>(
        settings: TransactionStreamSettings<TValue>,
    ): ReadableStream<TValue> {
        const {
            iterable,
            propagation,
            beforeStart,
            afterStart,
            beforeCommit,
            afterCommit,
            beforeAbort,
            afterAbort,
        } = settings;

        return ReadableStream.from(
            new OnStreamLifeCycle({
                onBeforeStart: async () => {
                    await this.#registerHooks("beforeStart", beforeStart);
                    await this.#registerHooks("afterStart", afterStart);

                    await this.#registerHooks("beforeCommit", beforeCommit);
                    await this.#registerHooks("afterCommit", afterCommit);

                    await this.#registerHooks("beforeAbort", beforeAbort);
                    await this.#registerHooks("afterAbort", afterAbort);
                },
                stream: this.#internalRunStream(propagation, iterable),
            }),
        );
    }
}
