/**
 * @module Lock
 */

import { RedisLockAdapter } from "@/lock/implementations/adapters/redis-lock-adapter/redis-lock-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisLockAdapterSettings } from "@/lock/implementations/adapters/redis-lock-adapter/redis-lock-adapter.js";

/**
 * Settings for {@link redisLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/lock/redis-lock-adapter"`
 * @group Implementations
 */
export type RedisLockProviderSettings = ToTokenDeps<
    Pick<RedisLockAdapterSettings, "database">
> &
    Omit<RedisLockAdapterSettings, "database"> &
    EnhancerSetting<RedisLockAdapter>;

/**
 * The tokens exposed by {@link redisLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/redis-lock-adapter"`
 * @group Implementations
 */
export type RedisLockExports = {
    redisLock: RedisLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisLockAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/redis-lock-adapter"`
 * @group Implementations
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
