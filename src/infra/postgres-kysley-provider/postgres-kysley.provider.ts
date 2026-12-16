import { Kysely, PostgresDialect } from "kysely";

import type { KyselyConfig, PostgresDialectConfig } from "kysely";
import type { Pool } from "pg";

import type {
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link postgresKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-kysley-provider"`
 * @group Implementations
 */
export type PostgresKysleyProviderSettings = ToTokenDeps<{
    postgres: Pool;
}> &
    Omit<KyselyConfig, "dialect"> & {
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

/**
 * Creates a provider factory that registers a Kysely client backed by PostgreSQL.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresKysley` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-kysley-provider"`
 * @group Implementations
 */
export function postgresKysleyProvider<TDatabase = any>(
    settings: PostgresKysleyProviderSettings,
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
