/**
 * @module EventBus
 */

import { optionalDiToken } from "@/di/contracts/_module-exports.js";
import { RedisEventBusAdapter } from "@/event-bus/implementations/adapters/redis-event-bus-adapter/redis-event-bus-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisEventBusAdapterSettings } from "@/event-bus/implementations/adapters/redis-event-bus-adapter/redis-event-bus-adapter.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";

/**
 * Settings for {@link redisEventBusProvider}.
 *
 * The `client`, `serde`, `executionContext` and `transactionContext` settings
 * are DI tokens resolved from the container. The latter two are optional.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/redis-event-bus-adapter"`
 * @group Implementations
 */
export type RedisEventBusProviderSettings =
    EnhancerSetting<RedisEventBusAdapter> &
        ToTokenDeps<Pick<RedisEventBusAdapterSettings, "client" | "serde">> &
        Omit<
            RedisEventBusAdapterSettings,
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
type RedisEventBusProviderDeps = {
    client: RedisEventBusAdapterSettings["client"];
    serde: RedisEventBusAdapterSettings["serde"];
    executionContext?: IExecutionContext | null;
    transactionContext?: ITransactionHooks | null;
};

/**
 * The tokens exposed by {@link redisEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/redis-event-bus-adapter"`
 * @group Implementations
 */
export type RedisEventBusExports = {
    redisEventBus: RedisEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisEventBusAdapter}.
 *
 * The adapter unsubscribes and closes its listener connection before the
 * container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/redis-event-bus-adapter"`
 * @group Implementations
 */
export function redisEventBusProvider(
    settings: RedisEventBusProviderSettings,
): ProviderFactory<RedisEventBusExports> {
    const {
        client,
        serde,
        executionContext,
        transactionContext,
        enhance,
        ...rest
    } = settings;
    const providerDeps: ToTokenDeps<RedisEventBusProviderDeps> = {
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
            redisEventBus: container.registerFactory({
                label: RedisEventBusAdapter.name,
                enhance,
                deps: providerDeps,
                factory: (deps) => {
                    const adapterSettings: RedisEventBusAdapterSettings = {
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
                    return new RedisEventBusAdapter(adapterSettings);
                },
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
