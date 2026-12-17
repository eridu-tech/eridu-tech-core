import { Pool } from "pg";

import type { PoolConfig } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link postgresPoolProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-pool-provider"`
 * @group Implementations
 */
export type PostgresPoolExports = {
    postgresPool: Pool;
};

/**
 * Creates a provider factory that registers a PostgreSQL pool.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresPool` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-pool-provider"`
 * @group Implementations
 */
export function postgresPoolProvider(
    settings: PoolConfig,
): ProviderFactory<PostgresPoolExports> {
    return (container) => {
        return {
            postgresPool: container.registerValue({
                label: Pool.name,
                value: new Pool(settings),
                onBeforeDeInit: async (database) => {
                    await database.end();
                },
            }),
        };
    };
}
