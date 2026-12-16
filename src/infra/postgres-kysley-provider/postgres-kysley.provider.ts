import { Kysely, PostgresDialect } from "kysely";

import type { KyselyConfig, PostgresDialectConfig } from "kysely";
import type { Pool } from "pg";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for a Kysely client backed by PostgreSQL.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-kysley-provider"`
 * @group Implementations
 */
export type PostgresKysleySettings = Omit<KyselyConfig, "dialect"> & {
    postgres: Pool;

    /**
     * Settings passed to the dialect, excluding the pool itself.
     */
    dialectSettings?: Omit<PostgresDialectConfig, "pool">;
};

/**
 * Settings for {@link postgresKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-kysley-provider"`
 * @group Implementations
 */
export type PostgresKysleyProviderSettings<TDatabase = any> = EnhancerSetting<
    Kysely<TDatabase>
> &
    ToTokenDeps<Pick<PostgresKysleySettings, "postgres">> &
    Omit<PostgresKysleySettings, "postgres">;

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
    settings: PostgresKysleyProviderSettings<TDatabase>,
): ProviderFactory<PostgresKysleyExports<TDatabase>> {
    const { postgres, dialectSettings, enhance, ...rest } = settings;
    return (container) => {
        return {
            postgresKysley: container.registerFactory({
                label: Kysely.name,
                enhance,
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
