import { Pool } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { PoolConfig } from "pg";

/**
 * The tokens exposed by {@link postgresPoolProvider}.
 */
export type PostgresPoolExports = {
    /**
     * PostgreSQL pool created with the provided settings.
     *
     * The pool is ended before container deinitialization.
     */
    postgresPool: Pool;
};

/**
 * Creates a provider factory that registers a PostgreSQL pool.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresPool` token.
 */
export function postgresPoolProvider(settings: PoolConfig): ProviderFactory<PostgresPoolExports> {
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
