/**
 * @module EventBus
 */

import { optionalDiToken } from "@/di/contracts/_module-exports.js";
import { PostgresEventBusAdapter } from "@/event-bus/implementations/adapters/postgres-event-bus-adapter/postgres-event-bus-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { PostgresEventBusAdapterSettings } from "@/event-bus/implementations/adapters/postgres-event-bus-adapter/postgres-event-bus-adapter.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Settings for {@link postgresEventBusProvider}.
 *
 * The `client`, `serde`, `executionContext` and `transactionContext` settings
 * are DI tokens resolved from the container. The latter two are optional.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Implementations
 */
export type PostgresEventBusProviderSettings =
    EnhancerSetting<PostgresEventBusAdapter> &
        ToTokenDeps<Pick<PostgresEventBusAdapterSettings, "client" | "serde">> &
        Omit<
            PostgresEventBusAdapterSettings,
            "client" | "serde" | "executionContext" | "transactionHooks"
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
type PostgresEventBusProviderDeps = {
    client: PostgresEventBusAdapterSettings["client"];
    serde: PostgresEventBusAdapterSettings["serde"];
    executionContext?: IExecutionContext | null;
    transactionContext?: ITransactionHooks | null;
};

/**
 * The tokens exposed by {@link postgresEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Implementations
 */
export type PostgresEventBusExports = {
    postgresEventBus: PostgresEventBusAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link PostgresEventBusAdapter}.
 *
 * The adapter stops listening before the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Implementations
 */
export function postgresEventBusProvider(
    settings: PostgresEventBusProviderSettings,
): ProviderFactory<PostgresEventBusExports> {
    const {
        client,
        serde,
        executionContext,
        transactionContext,
        enhance,
        ...rest
    } = settings;
    const providerDeps: ToTokenDeps<PostgresEventBusProviderDeps> = {
        client,
        serde,
    };
    if (executionContext !== undefined) {
        providerDeps.executionContext = optionalDiToken(executionContext);
    }
    if (transactionContext !== undefined) {
        providerDeps.transactionContext = optionalDiToken(transactionContext);
    }
    return (container) => {
        return {
            postgresEventBus: container.registerFactory({
                label: PostgresEventBusAdapter.name,
                enhance,
                deps: providerDeps,
                factory: (deps) => {
                    const adapterSettings: PostgresEventBusAdapterSettings = {
                        ...rest,
                        client: deps.client,
                        serde: deps.serde,
                    };
                    if (deps.executionContext != null) {
                        adapterSettings.executionContext =
                            deps.executionContext;
                    }
                    if (deps.transactionContext != null) {
                        adapterSettings.transactionHooks =
                            deps.transactionContext;
                    }
                    return new PostgresEventBusAdapter(adapterSettings);
                },
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
