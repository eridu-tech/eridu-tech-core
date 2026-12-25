import { Kysely, SqliteDialect } from "kysely";

import type { DiToken, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { Database } from "better-sqlite3";
import type { KyselyConfig, SqliteDialectConfig } from "kysely";

/**
 * Settings for {@link sqliteKysleyProvider}.
 */
export type SqliteKysleyProviderSettings = Omit<KyselyConfig, "dialect"> & {
    /**
     * DI token that resolves the SQLite database used by the Kysely dialect.
     */
    sqlite: DiToken<Database>;

    /**
     * Settings passed to the dialect, excluding the database itself.
     */
    dialectSettings?: Omit<SqliteDialectConfig, "database">;
};

/**
 * The tokens exposed by {@link sqliteKysleyProvider}.
 */
export type SqliteKysleyExports<TDatabase = unknown> = {
    /**
     * Kysely client backed by the injected SQLite database.
     */
    sqliteKysley: Kysely<TDatabase>;
};

/**
 * Creates a provider factory that registers a Kysely client backed by SQLite.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sqliteKysley` token.
 */
export function sqliteKysleyProvider<TDatabase = unknown>(
    settings: SqliteKysleyProviderSettings,
): ProviderFactory<SqliteKysleyExports<TDatabase>> {
    const { sqlite, dialectSettings, ...rest } = settings;
    return (container) => {
        return {
            sqliteKysley: container.registerFactory({
                label: Kysely.name,
                deps: {
                    sqlite,
                },
                factory: (deps) => {
                    return new Kysely<TDatabase>({
                        dialect: new SqliteDialect({
                            database: deps.sqlite,
                            ...dialectSettings,
                        }),
                        ...rest,
                    });
                },
            }),
        };
    };
}
