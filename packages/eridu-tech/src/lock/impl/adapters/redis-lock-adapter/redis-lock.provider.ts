import { RedisLockAdapter } from "@/lock/impl/adapters/redis-lock-adapter/redis-lock.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisLockAdapterSettings } from "@/lock/impl/adapters/redis-lock-adapter/redis-lock.adapter.js";

/**
 * Settings for {@link redisLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type RedisLockProviderSettings = EnhancerSetting<RedisLockAdapter> &
    ToTokenDeps<Pick<RedisLockAdapterSettings, "database">> &
    Omit<RedisLockAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisLockProvider}.
 */
export type RedisLockExports = {
    /**
     * The registered {@link RedisLockAdapter} instance.
     */
    redisLock: RedisLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisLockAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisLock` token.
 */
export function redisLockProvider(
    settings: RedisLockProviderSettings,
): ProviderFactory<RedisLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisLock: container.registerFactory({
                label: RedisLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisLockAdapter({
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
