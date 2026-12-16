/**
 * @module EventBus
 */

import { PostgresEventBusAdapter } from "@/event-bus/implementations/adapters/postgres-event-bus-adapter/postgres-event-bus-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { PostgresEventBusAdapterSettings } from "@/event-bus/implementations/adapters/postgres-event-bus-adapter/postgres-event-bus-adapter.js";

/**
 * Settings for {@link postgresEventBusProvider}.
 *
 * The `client` and `serde` settings are DI tokens resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Implementations
 */
export type PostgresEventBusProviderSettings =
    EnhancerSetting<PostgresEventBusAdapter> &
        ToTokenDeps<Pick<PostgresEventBusAdapterSettings, "client" | "serde">> &
        Omit<PostgresEventBusAdapterSettings, "client" | "serde">;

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
    const { client, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            postgresEventBus: container.registerFactory({
                label: PostgresEventBusAdapter.name,
                enhance,
                deps: {
                    client,
                    serde,
                },
                factory: (deps) => {
                    return new PostgresEventBusAdapter({
                        client: deps.client,
                        serde: deps.serde,
                        ...rest,
                    });
                },
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
