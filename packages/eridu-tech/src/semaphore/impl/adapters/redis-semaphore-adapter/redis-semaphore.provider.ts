import { RedisSemaphoreAdapter } from "@/semaphore/impl/adapters/redis-semaphore-adapter/redis-semaphore.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisSemaphoreAdapterSettings } from "@/semaphore/impl/adapters/redis-semaphore-adapter/redis-semaphore.adapter.js";

/**
 * Settings for {@link redisSemaphoreProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type RedisSemaphoreProviderSettings = EnhancerSetting<RedisSemaphoreAdapter> &
    ToTokenDeps<Pick<RedisSemaphoreAdapterSettings, "database">> &
    Omit<RedisSemaphoreAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisSemaphoreProvider}.
 */
export type RedisSemaphoreExports = {
    /**
     * The registered {@link RedisSemaphoreAdapter}.
     */
    redisSemaphore: RedisSemaphoreAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisSemaphoreAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisSemaphore` token.
 */
export function redisSemaphoreProvider(
    settings: RedisSemaphoreProviderSettings,
): ProviderFactory<RedisSemaphoreExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisSemaphore: container.registerFactory({
                label: RedisSemaphoreAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisSemaphoreAdapter({
                        database: deps.database,
                        ...rest,
                    });
                },
                onAfterInit: (adapter) => {
                    adapter.init();
                },
            }),
        };
    };
}
