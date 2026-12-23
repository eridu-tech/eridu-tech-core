/**
 * @module TransactionContext
 */

import { ProxyTransactionRunner } from "@/transaction-context/impl/core/proxy-transaction-context-resolver/proxy-transaction-runner.js";

import type {
    TransactionHookSettings,
    ITransactionContextResolver,
    ITransactionRunner,
    TransactionRunSettings,
    TransactionStreamSettings,
} from "@/transaction-context/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { AsyncLazy } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyTransactionContextResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type ProxyTransactionContextResolverSettings<TAdapters extends string = string> =
    ProxyResolverSettings<ITransactionContextResolver<TAdapters>>;

/**
 * An {@link ITransactionContextResolver} and {@link ITransactionRunner} that
 * delegate to a transaction context resolver resolved through the `get`
 * callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ITransactionRunner} that resolves the
 * resolver on each call.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export class ProxyTransactionContextResolver<
    TAdapters extends string = string,
> implements ITransactionContextResolver<TAdapters> {
    readonly #settings: ProxyTransactionContextResolverSettings<TAdapters>;

    constructor(settings: ProxyTransactionContextResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    #resolve(): ITransactionContextResolver<TAdapters> {
        return this.#settings.get();
    }

    use(adapterName?: TAdapters): ITransactionRunner {
        return new ProxyTransactionRunner(this.#settings, adapterName);
    }

    run<TValue = void>(settings: TransactionRunSettings<TValue>): Promise<TValue> {
        return this.use().run(settings);
    }

    runStream<TValue>(settings: TransactionStreamSettings<TValue>): ReadableStream<TValue> {
        return this.use().runStream(settings);
    }

    async afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#resolve().afterCommit(asyncInvocable, settings);
    }

    async beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#resolve().beforeCommit(asyncInvocable, settings);
    }

    async beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#resolve().beforeAbort(asyncInvocable, settings);
    }

    async afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#resolve().afterAbort(asyncInvocable, settings);
    }
}
