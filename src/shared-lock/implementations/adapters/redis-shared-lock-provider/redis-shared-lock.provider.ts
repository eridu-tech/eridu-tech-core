/**
 * @module SharedLock
 */

import { RedisSharedLockAdapter } from "@/shared-lock/implementations/adapters/redis-shared-lock-adapter/redis-shared-lock-adapter.js";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisSharedLockAdapterSettings } from "@/shared-lock/implementations/adapters/redis-shared-lock-adapter/redis-shared-lock-adapter.js";

/**
 * Settings for {@link redisSharedLockProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type RedisSharedLockProviderSettings = WithTokenDeps<
    RedisSharedLockAdapterSettings,
    "database"
>;

/**
 * The tokens exposed by {@link redisSharedLockProvider}.
 *
 * @group Implementations
 */
export type RedisSharedLockExports = {
    redisSharedLock: RedisSharedLockAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link RedisSharedLockAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisSharedLock` token.
 *
 * @group Implementations
 */
export function redisSharedLockProvider(
    settings: RedisSharedLockProviderSettings,
): ProviderFactory<RedisSharedLockExports> {
    const { database, ...rest } = settings;
    return (container) => {
        return {
            redisSharedLock: container.registerFactory({
                label: RedisSharedLockAdapter.name,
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
