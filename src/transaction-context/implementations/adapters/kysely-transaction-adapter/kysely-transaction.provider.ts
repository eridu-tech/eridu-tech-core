/**
 * @module TransactionContext
 */

import { KyselyTransactionAdapter } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/kysely-transaction-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselyTransactionAdapterSettings } from "@/transaction-context/implementations/adapters/kysely-transaction-adapter/_module-exports.js";

/**
 * Settings for {@link kyselyTransactionProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/kysely-transaction-adapter"`
 * @group Implementations
 */
export type KyselyTransactionProviderSettings<TDatabase = any> =
    EnhancerSetting<KyselyTransactionAdapter<TDatabase>> &
        ToTokenDeps<
            Pick<KyselyTransactionAdapterSettings<TDatabase>, "database">
        > &
        Omit<KyselyTransactionAdapterSettings<TDatabase>, "database">;

/**
 * The tokens exposed by {@link kyselyTransactionProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/kysely-transaction-adapter"`
 * @group Implementations
 */
export type KyselyTransactionExports<TDatabase = any> = {
    kyselyTransaction: KyselyTransactionAdapter<TDatabase>;
};

/**
 * Creates a provider factory that registers a {@link KyselyTransactionAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyTransaction` token.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/kysely-transaction-adapter"`
 * @group Implementations
 */
export function kyselyTransactionProvider<TDatabase = any>(
    settings: KyselyTransactionProviderSettings<TDatabase>,
): ProviderFactory<KyselyTransactionExports<TDatabase>> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyTransaction: container.registerFactory({
                label: KyselyTransactionAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyTransactionAdapter({
                        database: deps.database,
                        ...rest,
                    });
                },
            }),
        };
    };
}
