import { Pool } from "pg";

import type { PoolConfig } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link postgresProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-provider"`
 * @group Implementations
 */
export type PostgresProviderSettings = PoolConfig;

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
    return (container) => {
        return {
            postgres: container.registerValue({
                label: Pool.name,
                value: new Pool(settings),
                onBeforeDeInit: async (database) => {
                    await database.end();
                },
            }),
        };
    };
}
