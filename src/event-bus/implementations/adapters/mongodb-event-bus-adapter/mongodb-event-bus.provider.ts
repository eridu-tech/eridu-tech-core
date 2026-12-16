/**
 * @module EventBus
 */

import { MongodbEventBusAdapter } from "@/event-bus/implementations/adapters/mongodb-event-bus-adapter/mongodb-event-bus-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbEventBusAdapterSettings } from "@/event-bus/implementations/adapters/mongodb-event-bus-adapter/mongodb-event-bus-adapter.js";

/**
 * Settings for {@link mongodbEventBusProvider}.
 *
 * The `database` and `serde` settings are DI tokens resolved from the
 * container.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Implementations
 */
export type MongodbEventBusProviderSettings =
    EnhancerSetting<MongodbEventBusAdapter> &
        ToTokenDeps<
            Pick<MongodbEventBusAdapterSettings, "database" | "serde">
        > &
        Omit<MongodbEventBusAdapterSettings, "database" | "serde">;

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
    const { database, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbEventBus: container.registerFactory({
                label: MongodbEventBusAdapter.name,
                enhance,
                deps: {
                    database,
                    serde,
                },
                factory: (deps) => {
                    return new MongodbEventBusAdapter({
                        database: deps.database,
                        serde: deps.serde,
                        ...rest,
                    });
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
