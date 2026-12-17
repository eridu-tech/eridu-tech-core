/**
 * @module EventBus
 */

import { RedisEventBusAdapter } from "@/event-bus/implementations/adapters/redis-event-bus-adapter/redis-event-bus-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisEventBusAdapterSettings } from "@/event-bus/implementations/adapters/redis-event-bus-adapter/redis-event-bus-adapter.js";

/**
 * Settings for {@link redisEventBusProvider}.
 *
 * The `client` and `serde` settings are DI tokens resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/redis-event-bus-adapter"`
 * @group Implementations
 */
export type RedisEventBusProviderSettings =
    EnhancerSetting<RedisEventBusAdapter> &
        ToTokenDeps<Pick<RedisEventBusAdapterSettings, "client" | "serde">> &
        Omit<RedisEventBusAdapterSettings, "client" | "serde">;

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
    const { client, serde, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisEventBus: container.registerFactory({
                label: RedisEventBusAdapter.name,
                enhance,
                deps: {
                    client,
                    serde,
                },
                factory: (deps) => {
                    return new RedisEventBusAdapter({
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
