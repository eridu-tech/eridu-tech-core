/**
 * @module TransactionContext
 */

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    ITransactionContextResolver,
    ITransactionRunner,
    TransactionRunSettings,
    TransactionStreamSettings,
} from "@/transaction-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class ProxyTransactionRunner<
    TAdapters extends string = string,
> implements ITransactionRunner {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ITransactionContextResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ITransactionContextResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    run<TValue = void>(
        settings: TransactionRunSettings<TValue>,
    ): Promise<TValue> {
        return this.#getRunner().run(settings);
    }

    runStream<TValue>(
        settings: TransactionStreamSettings<TValue>,
    ): ReadableStream<TValue> {
        return this.#getRunner().runStream(settings);
    }

    #getRunner(): ITransactionRunner {
        const transactionContextResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        return transactionContextResolver.use(this.#adapterName);
    }
}
