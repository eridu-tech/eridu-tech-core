/**
 * @module TransactionContext
 */

import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";

import type {
    DiToken,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link noOpTransactionProvider}.
 *
 * The `client` setting is a DI token resolved from the container.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/no-op-transaction-adapter"`
 * @group Implementations
 */
export type NoOpTransactionProviderSettings<TClient = unknown> = {
    /**
     * The token of the base client that operates outside of any transaction.
     */
    client: DiToken<TClient>;
};

/**
 * The tokens exposed by {@link noOpTransactionProvider}.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/no-op-transaction-adapter"`
 * @group Implementations
 */
export type NoOpTransactionExports<TClient = unknown> = {
    noOpTransaction: NoOpTransactionAdapter<TClient>;
};

/**
 * Creates a provider factory that registers a {@link NoOpTransactionAdapter}.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `noOpTransaction` token.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/no-op-transaction-adapter"`
 * @group Implementations
 */
export function noOpTransactionProvider<TClient = unknown>(
    settings: NoOpTransactionProviderSettings<TClient>,
): ProviderFactory<NoOpTransactionExports<TClient>> {
    const { client } = settings;
    return (container) => {
        return {
            noOpTransaction: container.registerFactory({
                label: NoOpTransactionAdapter.name,
                deps: {
                    client,
                },
                factory: (deps) => {
                    return new NoOpTransactionAdapter(deps.client);
                },
            }),
        };
    };
}
