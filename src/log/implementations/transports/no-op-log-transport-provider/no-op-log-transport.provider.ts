/**
 * @module Log
 */

import { NoOpLogTransport } from "@/log/implementations/transports/no-op-log-transport/no-op-log-transport.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/no-op-log-transport-provider"`
 * @group Transports
 */
export type NoOpLogTransportExports = {
    noOpLogTransport: NoOpLogTransport;
};

/**
 * Creates a provider factory that registers a {@link NoOpLogTransport}.
 *
 * @returns A provider factory exposing the `noOpLogTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/no-op-log-transport-provider"`
 * @group Transports
 */
export function noOpLogTransportProvider(): ProviderFactory<NoOpLogTransportExports> {
    return (container) => {
        return {
            noOpLogTransport: container.registerValue({
                label: NoOpLogTransport.name,
                value: new NoOpLogTransport(),
            }),
        };
    };
}
