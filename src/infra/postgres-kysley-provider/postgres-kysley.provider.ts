import { Kysely, PostgresDialect } from "kysely";

import type { KyselyConfig, PostgresDialectConfig } from "kysely";
import type { Pool } from "pg";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

export type PostgresKysleyProviderSettings = Omit<KyselyConfig, "dialect"> & {
    postgres: Pool;

    /**
     * Settings passed to the dialect, excluding the pool itself.
     */
    dialectSettings?: Omit<PostgresDialectConfig, "pool">;
};

/**
 * The tokens exposed by {@link postgresKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-kysley-provider"`
 * @group Implementations
 */
export type PostgresKysleyExports<TDatabase = any> = {
    postgresKysley: Kysely<TDatabase>;
};

export function postgresKysleyProvider<TDatabase = any>(
    settings: WithTokenDeps<PostgresKysleyProviderSettings, "postgres">,
): ProviderFactory<PostgresKysleyExports<TDatabase>> {
    const { postgres, dialectSettings, ...rest } = settings;
    return (container) => {
        return {
            postgresKysley: container.registerFactory({
                label: Kysely.name,
                deps: {
                    postgres,
                },
                factory: (deps) => {
                    return new Kysely<TDatabase>({
                        dialect: new PostgresDialect({
                            pool: deps.postgres,
                            ...dialectSettings,
                        }),
                        ...rest,
                    });
                },
            }),
        };
    };
}
