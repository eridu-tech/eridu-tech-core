import { Kysely, PostgresDialect } from "kysely";

import type { DiToken, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { KyselyConfig, PostgresDialectConfig } from "kysely";
import type { Pool } from "pg";

/**
 * Settings for {@link postgresKysleyProvider}.
 */
export type PostgresKysleyProviderSettings = Omit<KyselyConfig, "dialect"> & {
    /**
     * DI token that resolves the PostgreSQL pool used by the Kysely dialect.
     */
    postgres: DiToken<Pool>;

    /**
     * Settings passed to the dialect, excluding the pool itself.
     */
    dialectSettings?: Omit<PostgresDialectConfig, "pool">;
};

/**
 * The tokens exposed by {@link postgresKysleyProvider}.
 */
export type PostgresKysleyExports<TDatabase = unknown> = {
    /**
     * Kysely client backed by the injected PostgreSQL pool.
     */
    postgresKysley: Kysely<TDatabase>;
};

/**
 * Creates a provider factory that registers a Kysely client backed by PostgreSQL.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresKysley` token.
 */
export function postgresKysleyProvider<TDatabase = unknown>(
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
