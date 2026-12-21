/**
 * @module EventBus
 */

import { optionalDiToken } from "@/di/contracts/_module-exports.js";
import { MongodbEventBusAdapter } from "@/event-bus/implementations/adapters/mongodb-event-bus-adapter/mongodb-event-bus-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbEventBusAdapterSettings } from "@/event-bus/implementations/adapters/mongodb-event-bus-adapter/mongodb-event-bus-adapter.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbEventBusProvider}.
 *
 * The `database`, `serde`, `executionContext` and `transactionContext`
 * settings are DI tokens resolved from the container. The latter two are
 * optional.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Implementations
 */
export type MongodbEventBusProviderSettings =
    EnhancerSetting<MongodbEventBusAdapter> &
        ToTokenDeps<
            Pick<MongodbEventBusAdapterSettings, "database" | "serde">
        > &
        Omit<
            MongodbEventBusAdapterSettings,
            "database" | "serde" | "executionContext" | "transactionHooks"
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
type MongodbEventBusProviderDeps = {
    database: MongodbEventBusAdapterSettings["database"];
    serde: MongodbEventBusAdapterSettings["serde"];
    executionContext?: IExecutionContext | null;
    transactionContext?: ITransactionHooks | null;
};

/**
 * The tokens exposed by {@link mongodbEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Implementations
 */
export type MongodbEventBusExports = {
    mongodbEventBus: MongodbEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbEventBusAdapter}.
 *
 * The adapter index is created after the container is initialized and its
 * internal listeners are removed before it is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Implementations
 */
export function mongodbEventBusProvider(
    settings: MongodbEventBusProviderSettings,
): ProviderFactory<MongodbEventBusExports> {
    const {
        database,
        serde,
        executionContext,
        transactionContext,
        enhance,
        ...rest
    } = settings;
    const providerDeps: ToTokenDeps<MongodbEventBusProviderDeps> = {
        database,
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
            mongodbEventBus: container.registerFactory({
                label: MongodbEventBusAdapter.name,
                enhance,
                deps: providerDeps,
                factory: (deps) => {
                    const adapterSettings: MongodbEventBusAdapterSettings = {
                        ...rest,
                        database: deps.database,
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
                    return new MongodbEventBusAdapter(adapterSettings);
                },
                onAfterInit: async (adapter) => {
                    await adapter.init();
                },
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
