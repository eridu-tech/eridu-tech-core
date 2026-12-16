/**
 * @module TransactionContext
 */

import { TransactionContextResolver } from "@/transaction-context/implementations/derivables/transaction-context-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionAdapter } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Named registry of transaction adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type TransactionAdapterTokens<TAdapters extends string = string> =
    Partial<Record<TAdapters, DiToken<ITransactionAdapter<any>>>>;

/**
 * Settings for {@link transactionContextResolverProvider}.
 *
 * Both the execution context and every adapter are DI tokens resolved from the
 * container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type TransactionContextResolverProviderSettings<
    TAdapters extends string = string,
> = {
    /**
     * Named registry of transaction adapter tokens.
     */
    adapters: TransactionAdapterTokens<TAdapters>;

    /**
     * The token of the execution context used by every adapter.
     */
    executionContext: DiToken<IExecutionContext>;

    /**
     * The alias of the adapter to use when none is explicitly specified.
     * Must be a key of `adapters`.
     */
    defaultAdapter?: NoInfer<TAdapters>;
} & EnhancerSetting<TransactionContextResolver<TAdapters>>;

/**
 * The tokens exposed by {@link transactionContextResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export type TransactionContextResolverExports<
    TAdapters extends string = string,
> = {
    transactionContextResolver: TransactionContextResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a
 * {@link TransactionContextResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `transactionContextResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context"`
 * @group Derivables
 */
export function transactionContextResolverProvider<
    TAdapters extends string = string,
>(
    settings: TransactionContextResolverProviderSettings<TAdapters>,
): ProviderFactory<TransactionContextResolverExports<TAdapters>> {
    const { adapters, executionContext, defaultAdapter, enhance } = settings;
    return (container) => {
        return {
            transactionContextResolver: container.registerFactory({
                label: TransactionContextResolver.name,
                enhance,
                deps: {
                    executionContext,
                    ...adapters,
                },
                factory: (deps) => {
                    const {
                        executionContext: executionContextService,
                        ...adapterServices
                    } = deps;
                    return new TransactionContextResolver<TAdapters>({
                        adapters: adapterServices,
                        executionContext: executionContextService,
                        defaultAdapter,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
