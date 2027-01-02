import { RedisOttAdapter } from "@/ott/impl/adapters/redis-ott-adapter/redis-ott.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisOttAdapterSettings } from "@/ott/impl/adapters/redis-ott-adapter/redis-ott.adapter.js";

/**
 * Settings for {@link redisOttProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type RedisOttProviderSettings = EnhancerSetting<RedisOttAdapter> &
    ToTokenDeps<Pick<RedisOttAdapterSettings, "database">> &
    Omit<RedisOttAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisOttProvider}.
 */
export type RedisOttExports = {
    /**
     * The registered {@link RedisOttAdapter} instance.
     */
    redisOtt: RedisOttAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisOttAdapter}.
 *
 * The atomic put command is registered after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisOtt` token.
 */
export function redisOttProvider(
    settings: RedisOttProviderSettings,
): ProviderFactory<RedisOttExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisOtt: container.registerFactory({
                label: RedisOttAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisOttAdapter({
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
