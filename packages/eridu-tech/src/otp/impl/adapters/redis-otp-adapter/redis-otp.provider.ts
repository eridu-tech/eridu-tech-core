import { RedisOtpAdapter } from "@/otp/impl/adapters/redis-otp-adapter/redis-otp.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { RedisOtpAdapterSettings } from "@/otp/impl/adapters/redis-otp-adapter/redis-otp.adapter.js";

/**
 * Settings for {@link redisOtpProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type RedisOtpProviderSettings = EnhancerSetting<RedisOtpAdapter> &
    ToTokenDeps<Pick<RedisOtpAdapterSettings, "database">> &
    Omit<RedisOtpAdapterSettings, "database">;

/**
 * The tokens exposed by {@link redisOtpProvider}.
 */
export type RedisOtpExports = {
    /**
     * The registered {@link RedisOtpAdapter} instance.
     */
    redisOtp: RedisOtpAdapter;
};

/**
 * Creates a provider factory that registers a {@link RedisOtpAdapter}.
 *
 * The atomic put command is registered after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redisOtp` token.
 */
export function redisOtpProvider(
    settings: RedisOtpProviderSettings,
): ProviderFactory<RedisOtpExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            redisOtp: container.registerFactory({
                label: RedisOtpAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new RedisOtpAdapter({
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
