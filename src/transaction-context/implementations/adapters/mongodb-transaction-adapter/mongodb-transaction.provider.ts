/**
 * @module TransactionContext
 */

import { MongodbTransactionAdapter } from "@/transaction-context/implementations/adapters/mongodb-transaction-adapter/_module-exports.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbTransactionAdapterSettings } from "@/transaction-context/implementations/adapters/mongodb-transaction-adapter/_module-exports.js";

/**
 * Settings for {@link mongodbTransactionProvider}.
 *
 * The `client` and `database` settings are DI tokens resolved from the
 * container.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/mongodb-transaction-adapter"`
 * @group Implementations
 */
export type MongodbTransactionProviderSettings =
    EnhancerSetting<MongodbTransactionAdapter> &
        ToTokenDeps<
            Pick<MongodbTransactionAdapterSettings, "client" | "database">
        > &
        Omit<MongodbTransactionAdapterSettings, "client" | "database">;

/**
 * The tokens exposed by {@link mongodbTransactionProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/mongodb-transaction-adapter"`
 * @group Implementations
 */
export type MongodbTransactionExports = {
    mongodbTransaction: MongodbTransactionAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbTransactionAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbTransaction` token.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/mongodb-transaction-adapter"`
 * @group Implementations
 */
export function mongodbTransactionProvider(
    settings: MongodbTransactionProviderSettings,
): ProviderFactory<MongodbTransactionExports> {
    const { client, database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbTransaction: container.registerFactory({
                label: MongodbTransactionAdapter.name,
                enhance,
                deps: {
                    client,
                    database,
                },
                factory: (deps) => {
                    return new MongodbTransactionAdapter({
                        client: deps.client,
                        database: deps.database,
                        ...rest,
                    });
                },
            }),
        };
    };
}
