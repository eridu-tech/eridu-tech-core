import Sqlite from "better-sqlite3";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { Database as SqliteDatabase, Options as SqliteOptions } from "better-sqlite3";

/**
 * Settings for {@link sqliteProvider}.
 */
export type SqliteProviderSettings = SqliteOptions & {
    /**
     * Path to the SQLite database file. When omitted, better-sqlite3 opens a
     * temporary anonymous database.
     */
    filename?: string | Buffer;
};

/**
 * The tokens exposed by {@link sqliteProvider}.
 */
export type SqliteExports = {
    /**
     * SQLite database created with the provided options.
     *
     * The database is closed before container deinitialization.
     */
    sqlite: SqliteDatabase;
};

/**
 * Creates a provider factory that registers a SQLite database.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sqlite` token.
 */
export function sqliteProvider(
    settings: SqliteProviderSettings = {},
): ProviderFactory<SqliteExports> {
    const { filename, ...rest } = settings;
    return (container) => {
        return {
            sqlite: container.registerValue({
                label: Sqlite.name,
                value: new Sqlite(filename, rest),
                onBeforeDeInit: (database) => {
                    database.close();
                },
            }),
        };
    };
}
