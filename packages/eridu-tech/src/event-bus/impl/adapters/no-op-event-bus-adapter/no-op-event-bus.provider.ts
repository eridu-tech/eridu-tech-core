import { optionalDiToken } from "@/di/contracts/_module-exports.js";
import { NoOpEventBusAdapter } from "@/event-bus/impl/adapters/no-op-event-bus-adapter/no-op-event-bus.adapter.js";

import type { DiToken, ProviderFactory, ToTokenDeps } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Settings for {@link noOpEventBusProvider}.
 *
 * The optional `executionContext` and `transactionContext` settings are DI
 * tokens resolved from the container.
 */
export type NoOpEventBusProviderSettings = {
    /**
     * Optional token of the execution context.
     */
    executionContext?: DiToken<IExecutionContext>;

    /**
     * Optional token of the transaction hooks.
     */
    transactionContext?: DiToken<ITransactionHooks>;
};

/**
 * @internal
 */
type NoOpEventBusProviderDeps = {
    executionContext?: IExecutionContext | null;
    transactionContext?: ITransactionHooks | null;
};

/**
 * The tokens exposed by {@link noOpEventBusProvider}.
 */
export type NoOpEventBusExports = {
    /**
     * The {@link NoOpEventBusAdapter} registered by {@link noOpEventBusProvider}.
     */
    noOpEventBus: NoOpEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpEventBusAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `noOpEventBus` token.
 */
export function noOpEventBusProvider(
    settings: NoOpEventBusProviderSettings = {},
): ProviderFactory<NoOpEventBusExports> {
    const { executionContext, transactionContext } = settings;
    const providerDeps: ToTokenDeps<NoOpEventBusProviderDeps> = {};
    if (executionContext !== undefined) {
        providerDeps.executionContext = optionalDiToken(executionContext);
    }
    if (transactionContext !== undefined) {
        providerDeps.transactionContext = optionalDiToken(transactionContext);
    }
    return (container) => {
        return {
            noOpEventBus: container.registerFactory({
                label: NoOpEventBusAdapter.name,
                deps: providerDeps,
                factory: () => new NoOpEventBusAdapter(),
            }),
        };
    };
}
