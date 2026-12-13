/**
 * @module TransactionContext
 */

import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/no-op-transaction-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link noOpTransactionProvider}.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 *
 * @group Implementations
 */
export type NoOpTransactionProviderSettings<TClient = unknown> = {
    /**
     * The base client that operates outside of any transaction.
     */
    client: TClient;
};

/**
 * The tokens exposed by {@link noOpTransactionProvider}.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 *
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
 * @group Implementations
 */
export function noOpTransactionProvider<TClient = unknown>(
    settings: NoOpTransactionProviderSettings<TClient>,
): ProviderFactory<NoOpTransactionExports<TClient>> {
    return (container) => {
        return {
            noOpTransaction: container.registerValue({
                label: NoOpTransactionAdapter.name,
                value: new NoOpTransactionAdapter(settings.client),
            }),
        };
    };
}
