/**
 * @module TransactionContext
 */

import type {
    ITransactionRunner,
    TransactionRunSettings,
    TransactionStreamSettings,
} from "@/transaction-context/contracts/_module-exports.js";
import type { ProxyTransactionContextResolverSettings } from "@/transaction-context/implementations/derivables/proxy-transaction-context-resolver/proxy-transaction-context-resolver.js";

/**
 * @internal
 */
export class ProxyTransactionRunner<
    TAdapters extends string = string,
> implements ITransactionRunner {
    readonly #settings: ProxyTransactionContextResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: Pick<
            Required<ProxyTransactionContextResolverSettings<TAdapters>>,
            "get"
        >,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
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
        const transactionContextResolver = this.#settings.get();
        return transactionContextResolver.use(this.#adapterName);
    }
}
