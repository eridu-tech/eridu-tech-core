import Sqlite from "better-sqlite3";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type {
    Database as SqliteDatabase,
    Options as SqliteOptions,
} from "better-sqlite3";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

export type SqliteProviderSettings = SqliteOptions & {
    filename?: string | Buffer;
};

export function sqliteProvider(
    settings: SqliteProviderSettings = {},
): ProviderFactory<{ sqlite: SqliteDatabase }> {
    const { filename, ...rest } = settings;
    return defineProviderFactory((container) => {
        return {
            sqlite: container.registerValue({
                label: Sqlite.name,
                value: new Sqlite(filename, rest),
                onBeforeDeInit: (database) => {
                    database.close();
                },
            }),
        };
    });
}
