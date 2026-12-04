/**
 * @module TransactionContext
 */

import { ProxyTransactionRunner } from "@/transaction-context/implementations/derivables/di/proxy-transaction-context-resolver/proxy-transaction-runner.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    TransactionHookSettings,
    ITransactionContextResolver,
    ITransactionRunner,
    TransactionRunSettings,
    TransactionStreamSettings,
} from "@/transaction-context/contracts/_module-exports.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyTransactionContextResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/di"`
 * @group Derivables
 */
export type ProxyTransactionContextResolverSettings<
    TAdapters extends string = string,
> = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<ITransactionContextResolver<TAdapters>>;
};

/**
 * An {@link ITransactionContextResolver} and {@link ITransactionRunner} that resolve the
 * underlying resolver from a dependency-injection container.
 *
 * Construct the proxy with a {@link ProxyTransactionContextResolverSettings}.
 *
 * The `resolverToken` is resolved through the container on every operation via
 * {@link IServiceResolver.resolveOrFail}, and the operation is then delegated to the
 * resolved {@link ITransactionContextResolver}. Because resolution happens lazily, every
 * `LIFETIME` is supported:
 *
 * - `SINGLETON` and `TRANSIENT` registrations can be used once
 *   `IContainer.init()` has been awaited.
 * - `SCOPED` registrations are resolved per operation, so the proxy must be used
 *   inside `IContainer.run()`; resolving it outside of a scope throws.
 *
 * `use()` returns a lightweight {@link ITransactionRunner} that performs the same
 * per-operation resolution.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/di"`
 * @group Derivables
 */
export class ProxyTransactionContextResolver<
    TAdapters extends string = string,
> implements ITransactionContextResolver<TAdapters> {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ITransactionContextResolver<TAdapters>>;

    constructor(settings: ProxyTransactionContextResolverSettings<TAdapters>) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    use(adapterName?: TAdapters): ITransactionRunner {
        return new ProxyTransactionRunner(
            this.#container,
            this.#resolverToken,
            adapterName,
        );
    }

    run<TValue = void>(
        settings: TransactionRunSettings<TValue>,
    ): Promise<TValue> {
        return this.use().run(settings);
    }

    runStream<TValue>(
        settings: TransactionStreamSettings<TValue>,
    ): ReadableStream<TValue> {
        return this.use().runStream(settings);
    }

    async beforeStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .beforeStart(asyncInvocable, settings);
    }

    async afterStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .afterStart(asyncInvocable, settings);
    }

    async afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .afterCommit(asyncInvocable, settings);
    }

    async beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .beforeCommit(asyncInvocable, settings);
    }

    async beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .beforeAbort(asyncInvocable, settings);
    }

    async afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .afterAbort(asyncInvocable, settings);
    }
}
