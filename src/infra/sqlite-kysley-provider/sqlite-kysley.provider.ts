import { Kysely, SqliteDialect } from "kysely";

import type { Database as SqliteDatabase } from "better-sqlite3";
import type { KyselyConfig, SqliteDialectConfig } from "kysely";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link sqliteKysleyProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-kysley-provider"`
 * @group Implementations
 */
export type SqliteKysleyProviderSettings<TDatabase = any> = EnhancerSetting<
    Kysely<TDatabase>
> &
    ToTokenDeps<{
        sqlite: SqliteDatabase;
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
    settings: SqliteKysleyProviderSettings<TDatabase>,
): ProviderFactory<SqliteKysleyExports<TDatabase>> {
    const { sqlite, dialectSettings, enhance, ...rest } = settings;
    return (container) => {
        return {
            sqliteKysley: container.registerFactory({
                label: Kysely.name,
                enhance,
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
