import { Kysely, SqliteDialect } from "kysely";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { Database as SqliteDatabase } from "better-sqlite3";
import type { KyselyConfig, SqliteDialectConfig } from "kysely";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

export type SqliteKysleyProviderSettings = Omit<KyselyConfig, "dialect"> & {
    sqlite: SqliteDatabase;

    /**
     * Settings passed to the dialect, excluding the database itself.
     */
    dialectSettings?: Omit<SqliteDialectConfig, "database">;
};

export function sqliteKysleyProvider<TDatabase = unknown>(
    settings: WithTokenDeps<SqliteKysleyProviderSettings, "sqlite">,
): ProviderFactory<{ sqliteKysley: Kysely<TDatabase> }> {
    const { sqlite, dialectSettings, ...rest } = settings;
    return defineProviderFactory((container) => {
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
    });
}
