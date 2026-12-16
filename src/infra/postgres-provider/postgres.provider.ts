import { Pool } from "pg";

import type { PoolConfig } from "pg";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link postgresProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-provider"`
 * @group Implementations
 */
export type PostgresProviderSettings = PoolConfig & EnhancerSetting<Pool>;

/**
 * The tokens exposed by {@link postgresProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-provider"`
 * @group Implementations
 */
export type PostgresExports = {
    postgres: Pool;
};

/**
 * Creates a provider factory that registers a PostgreSQL pool.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgres` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-provider"`
 * @group Implementations
 */
export function postgresProvider(
    settings: PostgresProviderSettings,
): ProviderFactory<PostgresExports> {
    const { enhance, ...poolConfig } = settings;
    return (container) => {
        return {
            postgres: container.registerValue({
                label: Pool.name,
                enhance,
                value: new Pool(poolConfig),
                onBeforeDeInit: async (database) => {
                    await database.end();
                },
            }),
        };
    };
}
