/**
 * @module Log
 */

import { NoOpLogAdapter } from "@/log/impl/adapters/no-op-log-adapter/no-op-log-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpLogAdapterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/no-op-log-adapter"`
 * @group Adapters
 */
export type NoOpLogAdapterExports = {
    noOpLogAdapter: NoOpLogAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpLogAdapter}.
 *
 * @returns A provider factory exposing the `noOpLogAdapter` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/no-op-log-adapter"`
 * @group Adapters
 */
export function noOpLogAdapterProvider(): ProviderFactory<NoOpLogAdapterExports> {
    return (container) => {
        return {
            noOpLogAdapter: container.registerValue({
                label: NoOpLogAdapter.name,
                value: new NoOpLogAdapter(),
            }),
        };
    };
}
