/**
 * @module Log
 */

import { MemoryLogTransport } from "@/log/implementations/transports/memory-log-transport/memory-log-transport.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link memoryLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/memory-log-transport-provider"`
 * @group Transports
 */
export type MemoryLogTransportProviderSettings =
    EnhancerSetting<MemoryLogTransport>;

/**
 * The tokens exposed by {@link memoryLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/memory-log-transport-provider"`
 * @group Transports
 */
export type MemoryLogTransportExports = {
    memoryLogTransport: MemoryLogTransport;
};

/**
 * Creates a provider factory that registers a {@link MemoryLogTransport}.
 *
 * The stored entries are cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryLogTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/memory-log-transport-provider"`
 * @group Transports
 */
export function memoryLogTransportProvider(
    settings: MemoryLogTransportProviderSettings = {},
): ProviderFactory<MemoryLogTransportExports> {
    return (container) => {
        return {
            memoryLogTransport: container.registerValue({
                label: MemoryLogTransport.name,
                enhance: settings.enhance,
                value: new MemoryLogTransport(),
                onBeforeDeInit: (transport) => {
                    transport.clear();
                },
            }),
        };
    };
}
