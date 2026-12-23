/**
 * @module TransactionContext
 */

import { postgresKysleyProvider } from "@/infra/impl/adapters/postgres-kysley-provider/_module-exports.js";
import { kyselyTransactionProvider } from "@/transaction-context/impl/adapters/kysely-transaction-adapter/_module-exports.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type {
    PostgresKysleyExports,
    PostgresKysleyProviderSettings,
} from "@/infra/impl/adapters/postgres-kysley-provider/_module-exports.js";
import type {
    KyselyTransactionExports,
    KyselyTransactionProviderSettings,
} from "@/transaction-context/impl/adapters/kysely-transaction-adapter/_module-exports.js";

/**
 * Settings for {@link postgresTransactionBundleProvider}.
 *
 * `postgres` is a DI token; the bundled transaction adapter receives the
 * created `postgresKysley` token automatically.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/postgres-transaction-bundle-provider"`
 * @group Implementations
 */
export type PostgresTransactionBundleProviderSettings<TDatabase = unknown> =
    PostgresKysleyProviderSettings & Omit<KyselyTransactionProviderSettings<TDatabase>, "database">;

/**
 * Tokens exposed by {@link postgresTransactionBundleProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/postgres-transaction-bundle-provider"`
 * @group Implementations
 */
export type PostgresTransactionBundleExports<TDatabase = unknown> =
    PostgresKysleyExports<TDatabase> & KyselyTransactionExports<TDatabase>;

/**
 * Creates a provider factory that registers a PostgreSQL-backed Kysely client
 * and a transaction adapter wired to it.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `postgresKysley` and `kyselyTransaction` tokens.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/postgres-transaction-bundle-provider"`
 * @group Implementations
 */
export function postgresTransactionBundleProvider<TDatabase = unknown>(
    settings: PostgresTransactionBundleProviderSettings<TDatabase>,
): ProviderFactory<PostgresTransactionBundleExports<TDatabase>> {
    return (container) => {
        const { postgresKysley } = container.registerProvider(
            postgresKysleyProvider<TDatabase>(settings),
        );
        const { kyselyTransaction } = container.registerProvider(
            kyselyTransactionProvider<TDatabase>({
                database: postgresKysley,
                ...settings,
            }),
        );
        return { postgresKysley, kyselyTransaction };
    };
}
