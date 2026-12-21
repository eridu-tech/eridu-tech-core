/**
 * @module EventBus
 */

import { optionalDiToken } from "@/di/contracts/_module-exports.js";
import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MemoryEventBusAdapterSettings } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Settings for {@link memoryEventBusProvider}.
 *
 * The optional `executionContext` and `transactionContext` settings are DI
 * tokens resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export type MemoryEventBusProviderSettings =
    EnhancerSetting<MemoryEventBusAdapter> &
        Omit<
            MemoryEventBusAdapterSettings,
            "executionContext" | "transactionHooks"
        > & {
            /**
             * Optional token of the execution context used to propagate values
             * across dispatched events.
             */
            executionContext?: DiToken<IExecutionContext>;

            /**
             * Optional token of the transaction hooks that dispatches events
             * after the active transaction commits.
             */
            transactionContext?: DiToken<ITransactionHooks>;
        };

/**
 * @internal
 */
type MemoryEventBusProviderDeps = {
    executionContext?: IExecutionContext | null;
    transactionContext?: ITransactionHooks | null;
};

/**
 * The tokens exposed by {@link memoryEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export type MemoryEventBusExports = {
    memoryEventBus: MemoryEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryEventBusAdapter}.
 *
 * The adapter listeners are removed when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export function memoryEventBusProvider(
    settings: MemoryEventBusProviderSettings = {},
): ProviderFactory<MemoryEventBusExports> {
    const { executionContext, transactionContext, enhance, ...rest } = settings;
    const providerDeps: ToTokenDeps<MemoryEventBusProviderDeps> = {};
    if (executionContext !== undefined) {
        providerDeps.executionContext = optionalDiToken(executionContext);
    }
    if (transactionContext !== undefined) {
        providerDeps.transactionContext = optionalDiToken(transactionContext);
    }
    return (container) => {
        return {
            memoryEventBus: container.registerFactory({
                label: MemoryEventBusAdapter.name,
                enhance,
                deps: providerDeps,
                factory: (deps) => {
                    const adapterSettings: MemoryEventBusAdapterSettings = {
                        ...rest,
                    };
                    if (deps.executionContext != null) {
                        adapterSettings.executionContext =
                            deps.executionContext;
                    }
                    if (deps.transactionContext != null) {
                        adapterSettings.transactionHooks =
                            deps.transactionContext;
                    }
                    return new MemoryEventBusAdapter(adapterSettings);
                },
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
