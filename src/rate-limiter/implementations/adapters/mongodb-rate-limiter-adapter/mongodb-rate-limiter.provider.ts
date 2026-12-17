/**
 * @module RateLimiter
 */

import { MongdobRateLimiter } from "@/rate-limiter/implementations/adapters/mongodb-rate-limiter-adapter/mongodb-rate-limiter-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbRateLimiterSettings } from "@/rate-limiter/implementations/adapters/mongodb-rate-limiter-adapter/mongodb-rate-limiter-adapter.js";

/**
 * Settings for {@link mongodbRateLimiterProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/mongodb-rate-limiter-adapter"`
 * @group Implementations
 */
export type MongodbRateLimiterProviderSettings =
    EnhancerSetting<MongdobRateLimiter> &
        ToTokenDeps<Pick<MongodbRateLimiterSettings, "database">> &
        Omit<MongodbRateLimiterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/mongodb-rate-limiter-adapter"`
 * @group Implementations
 */
export type MongodbRateLimiterExports = {
    mongodbRateLimiter: MongdobRateLimiter;
};

/**
 * Creates a provider factory that registers a
 * {@link MongodbRateLimiterAdapter}.
 *
 * The adapter index is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbRateLimiter` token.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/mongodb-rate-limiter-adapter"`
 * @group Implementations
 */
export function mongodbRateLimiterProvider(
    settings: MongodbRateLimiterProviderSettings,
): ProviderFactory<MongodbRateLimiterExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbRateLimiter: container.registerFactory({
                label: MongdobRateLimiter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongdobRateLimiter({
                        database: deps.database,
                        ...rest,
                    });
                },
                onAfterInit: async (adapter) => {
                    await adapter.init();
                },
            }),
        };
    };
}
