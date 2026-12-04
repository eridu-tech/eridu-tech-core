/**
 * @module TransactionContext
 */

import { genericToken } from "@/di/contracts/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/_module.js";
import { MultiTransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context-resolver/multi-transaction-hooks.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    TransactionHookSettings,
    ITransactionAdapter,
    ITransactionHooks,
    ITransactionContextResolver,
    ITransactionContextBase,
} from "@/transaction-context/contracts/_module-exports.js";
import type { AsyncLazy, IInitizable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type TransactionAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, ITransactionAdapter<any>>
>;

/**
 * Configuration for `TransactionContextResolver`.
 * Provide named transaction adapters and their shared execution context.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type TransactionContextResolverSettings<
    TAdapters extends string = string,
> = {
    /**
     * Named registry of transaction adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
     */
    adapters: TransactionAdapters<TAdapters>;

    /**
     * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
     */
    defaultAdapter?: NoInfer<TAdapters>;

    /** The execution context used by every registered transaction adapter. */
    executionContext: IExecutionContext;
};

/**
 * Resolves named transaction adapters into transaction contexts.
 * Call `init()` before using `use()` or `afterCommit()`.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export class TransactionContextResolver<TAdapters extends string = string>
    implements
        ITransactionHooks,
        ITransactionContextResolver<TAdapters>,
        IInitizable
{
    #hooks?: ITransactionHooks;

    readonly #settings: TransactionContextResolverSettings<TAdapters>;

    constructor(settings: TransactionContextResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #transactionContexts = {} as Partial<
        Record<TAdapters, TransactionContext>
    >;

    init(): void {
        const { adapters, executionContext } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const transactionContext = new TransactionContext({
                adapter,
                executionContext,
                token: genericToken<any>(adapterName),
            });
            this.#transactionContexts[adapterName] = transactionContext;
        }
        const transactionContexts = Object.values(
            this.#transactionContexts,
        ).filter((transactionContext) => {
            return transactionContext instanceof TransactionContext;
        });
        this.#hooks = new MultiTransactionHooks(transactionContexts);
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): ITransactionContextBase<any> {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                TransactionContext.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const transactionContext = this.#transactionContexts[adapterName];
        if (transactionContext === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return transactionContext;
    }

    async beforeStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.beforeStart(asyncInvocable, settings);
    }

    async afterStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.afterStart(asyncInvocable, settings);
    }

    async beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.beforeCommit(asyncInvocable, settings);
    }

    async afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.afterCommit(asyncInvocable, settings);
    }

    async beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.beforeAbort(asyncInvocable, settings);
    }

    async afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        await this.#hooks?.afterAbort(asyncInvocable, settings);
    }
}
