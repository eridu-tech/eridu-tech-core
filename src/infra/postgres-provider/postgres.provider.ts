import { Pool } from "pg";

import type { PoolConfig } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link postgresProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-provider"`
 * @group Implementations
 */
export type PostgresExports = {
    postgres: Pool;
};

export function postgresProvider(
    settings: PoolConfig,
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
