import { RedisSharedLockAdapter } from "@/shared-lock/impl/adapters/redis-shared-lock-adapter/redis-shared-lock.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisSharedLockAdapterSettings } from "@/shared-lock/impl/adapters/redis-shared-lock-adapter/redis-shared-lock.adapter.js";

/**
 * Settings for {@link redisSharedLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type RedisSharedLockProviderSettings = EnhancerSetting<RedisSharedLockAdapter> &
    ToTokenDeps<Pick<RedisSharedLockAdapterSettings, "database">> &
    Omit<RedisSharedLockAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisSharedLockProvider}.
 */
export type RedisSharedLockExports = {
    /**
     * The registered {@link RedisSharedLockAdapter} instance.
     */
    redisSharedLock: RedisSharedLockAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link RedisSharedLockAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisSharedLock` token.
 */
export function redisSharedLockProvider(
    settings: RedisSharedLockProviderSettings,
): ProviderFactory<RedisSharedLockExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisSharedLock: container.registerFactory({
                label: RedisSharedLockAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisSharedLockAdapter({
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
