import { Kysely, SqliteDialect } from "kysely";

import type { Database } from "better-sqlite3";
import type { KyselyConfig, SqliteDialectConfig } from "kysely";

import type {
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link sqliteKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-kysley-provider"`
 * @group Implementations
 */
export type SqliteKysleyProviderSettings = ToTokenDeps<{
    sqlite: Database;
}> &
    Omit<KyselyConfig, "dialect"> & {
        /**
         * Settings passed to the dialect, excluding the database itself.
         */
        dialectSettings?: Omit<SqliteDialectConfig, "database">;
    };

/**
 * The tokens exposed by {@link sqliteKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-kysley-provider"`
 * @group Implementations
 */
export type SqliteKysleyExports<TDatabase = any> = {
    sqliteKysley: Kysely<TDatabase>;
};

/**
 * Creates a provider factory that registers a Kysely client backed by SQLite.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sqliteKysley` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-kysley-provider"`
 * @group Implementations
 */
export function sqliteKysleyProvider<TDatabase = any>(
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
