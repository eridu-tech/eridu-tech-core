/**
 * @module RateLimiter
 */

import { KyselyRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/kysely-rate-limiter-adapter/kysely-rate-limiter-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselyRateLimiterAdapterSettings } from "@/rate-limiter/implementations/adapters/kysely-rate-limiter-adapter/kysely-rate-limiter-adapter.js";

/**
 * Settings for {@link kyselyRateLimiterProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/kysely-rate-limiter-adapter"`
 * @group Implementations
 */
export type KyselyRateLimiterProviderSettings =
    EnhancerSetting<KyselyRateLimiterAdapter> &
        ToTokenDeps<Pick<KyselyRateLimiterAdapterSettings, "database">> &
        Omit<KyselyRateLimiterAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselyRateLimiterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/kysely-rate-limiter-adapter"`
 * @group Implementations
 */
export type KyselyRateLimiterExports = {
    kyselyRateLimiter: KyselyRateLimiterAdapter;
};

/**
 * Creates a provider factory that registers a
 * {@link KyselyRateLimiterAdapter}.
 *
 * The adapter schema is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyRateLimiter` token.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/kysely-rate-limiter-adapter"`
 * @group Implementations
 */
export function kyselyRateLimiterProvider(
    settings: KyselyRateLimiterProviderSettings,
): ProviderFactory<KyselyRateLimiterExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyRateLimiter: container.registerFactory({
                label: KyselyRateLimiterAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyRateLimiterAdapter({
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
