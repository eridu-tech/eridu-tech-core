import { mongodbDbProvider } from "@/infra/impl/adapters/mongodb-db-provider/_module-exports.js";
import { mongodbTransactionProvider } from "@/transaction-context/impl/adapters/mongodb-transaction-adapter/_module-exports.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type {
    MongodbDbExports,
    MongodbDbProviderSettings,
} from "@/infra/impl/adapters/mongodb-db-provider/_module-exports.js";
import type {
    MongodbTransactionExports,
    MongodbTransactionProviderSettings,
} from "@/transaction-context/impl/adapters/mongodb-transaction-adapter/_module-exports.js";

/**
 * Settings for {@link mongodbTransactionBundleProvider}.
 *
 * `mongodb` and `client` are DI tokens; the bundled transaction adapter receives
 * the created `mongodbDb` token automatically.
 */
export type MongodbTransactionBundleProviderSettings = MongodbDbProviderSettings &
    Omit<MongodbTransactionProviderSettings, "database">;

/**
 * Tokens exposed by {@link mongodbTransactionBundleProvider}.
 */
export type MongodbTransactionBundleExports = MongodbDbExports & MongodbTransactionExports;

/**
 * Creates a provider factory that registers a MongoDB database and a
 * transaction adapter wired to it.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbDb` and `mongodbTransaction` tokens.
 */
export function mongodbTransactionBundleProvider(
    settings: MongodbTransactionBundleProviderSettings,
): ProviderFactory<MongodbTransactionBundleExports> {
    return (container) => {
        const { mongodbDb } = container.registerProvider(mongodbDbProvider(settings));
        const { mongodbTransaction } = container.registerProvider(
            mongodbTransactionProvider({
                database: mongodbDb,
                ...settings,
            }),
        );
        return { mongodbDb, mongodbTransaction };
    };
}
