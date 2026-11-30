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
    TransactionPropagation,
} from "@/transaction-context/contracts/_module-exports.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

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

    runStream<TValue>(iterable: AsyncIterable<TValue>): ReadableStream<TValue>;
    runStream<TValue>(
        propagation: TransactionPropagation,
        iterable: AsyncIterable<TValue>,
    ): ReadableStream<TValue>;
    // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/explicit-module-boundary-types
    runStream(propagation: any, iterable?: any): ReadableStream {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return
        return this.#getRunner().runStream(propagation, iterable);
    }

    #getRunner(): ITransactionRunner {
        const transactionContextResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        return transactionContextResolver.use(this.#adapterName);
    }

    run<TValue = void>(asyncInvocable: AsyncLazy<TValue>): Promise<TValue>;
    run<TValue = void>(
        propagation: TransactionPropagation,
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue>;
    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async run(propagation: any, asyncInvocable?: any): Promise<any> {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        return this.#getRunner().run(propagation, asyncInvocable);
    }
}
