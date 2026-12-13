/**
 * @module TransactionContext
 */

import { MongodbTransactionAdapter } from "@/transaction-context/implementations/adapters/mongodb-transaction-adapter/mongodb-transaction-adapter.js";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbTransactionAdapterSettings } from "@/transaction-context/implementations/adapters/mongodb-transaction-adapter/mongodb-transaction-adapter.js";

/**
 * Settings for {@link mongodbTransactionProvider}.
 *
 * The `client` and `database` settings are DI tokens resolved from the
 * container.
 *
 * @group Implementations
 */
export type MongodbTransactionProviderSettings = WithTokenDeps<
    MongodbTransactionAdapterSettings,
    "client" | "database"
>;

/**
 * The tokens exposed by {@link mongodbTransactionProvider}.
 *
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
 * @group Implementations
 */
export function mongodbTransactionProvider(
    settings: MongodbTransactionProviderSettings,
): ProviderFactory<MongodbTransactionExports> {
    const { client, database, ...rest } = settings;
    return (container) => {
        return {
            mongodbTransaction: container.registerFactory({
                label: MongodbTransactionAdapter.name,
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
