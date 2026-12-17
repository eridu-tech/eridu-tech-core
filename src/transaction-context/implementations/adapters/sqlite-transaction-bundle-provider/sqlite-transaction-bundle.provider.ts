/**
 * @module TransactionContext
 */

import { sqliteKysleyProvider } from "@/infra/sqlite-kysley-provider/_module-exports.js";
import { kyselyTransactionProvider } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type {
    SqliteKysleyExports,
    SqliteKysleyProviderSettings,
} from "@/infra/sqlite-kysley-provider/_module-exports.js";
import type {
    KyselyTransactionExports,
    KyselyTransactionProviderSettings,
} from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";

/**
 * Settings for {@link sqliteTransactionBundleProvider}.
 *
 * `sqlite` is a DI token; the bundled transaction adapter receives the created
 * `sqliteKysley` token automatically.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/sqlite-transaction-bundle-provider"`
 * @group Implementations
 */
export type SqliteTransactionBundleProviderSettings<TDatabase = any> =
    SqliteKysleyProviderSettings &
        Omit<KyselyTransactionProviderSettings<TDatabase>, "database">;

/**
 * Tokens exposed by {@link sqliteTransactionBundleProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/sqlite-transaction-bundle-provider"`
 * @group Implementations
 */
export type SqliteTransactionBundleExports<TDatabase = any> =
    SqliteKysleyExports<TDatabase> & KyselyTransactionExports<TDatabase>;

/**
 * Creates a provider factory that registers a SQLite-backed Kysely client and
 * a transaction adapter wired to it.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sqliteKysley` and `kyselyTransaction` tokens.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/sqlite-transaction-bundle-provider"`
 * @group Implementations
 */
export function sqliteTransactionBundleProvider<TDatabase = any>(
    settings: SqliteTransactionBundleProviderSettings<TDatabase>,
): ProviderFactory<SqliteTransactionBundleExports<TDatabase>> {
    return (container) => {
        const { sqliteKysley } = container.registerProvider(
            sqliteKysleyProvider<TDatabase>(settings),
        );
        const { kyselyTransaction } = container.registerProvider(
            kyselyTransactionProvider<TDatabase>({
                database: sqliteKysley,
                ...settings,
            }),
        );
        return { sqliteKysley, kyselyTransaction };
    };
}
