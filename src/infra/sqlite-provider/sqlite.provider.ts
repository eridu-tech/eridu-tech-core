import Sqlite from "better-sqlite3";

import type {
    Database as SqliteDatabase,
    Options as SqliteOptions,
} from "better-sqlite3";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link sqliteProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-provider"`
 * @group Implementations
 */
export type SqliteProviderSettings = EnhancerSetting<SqliteDatabase> &
    SqliteOptions & {
        filename?: string | Buffer;
    };

/**
 * The tokens exposed by {@link sqliteProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-provider"`
 * @group Implementations
 */
export type SqliteExports = {
    sqlite: SqliteDatabase;
};

/**
 * Creates a provider factory that registers a SQLite database.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sqlite` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sqlite-provider"`
 * @group Implementations
 */
export function sqliteProvider(
    settings: SqliteProviderSettings = {},
): ProviderFactory<SqliteExports> {
    const { filename, enhance, ...rest } = settings;
    return (container) => {
        return {
            sqlite: container.registerValue({
                label: Sqlite.name,
                enhance,
                value: new Sqlite(filename, rest),
                onBeforeDeInit: (database) => {
                    database.close();
                },
            }),
        };
    };
}
