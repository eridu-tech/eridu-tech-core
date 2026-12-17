/**
 * @module EventBus
 */

import { NoOpEventBusAdapter } from "@/event-bus/implementations/adapters/no-op-event-bus-adapter/no-op-event-bus-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/no-op-event-bus-adapter"`
 * @group Implementations
 */
export type NoOpEventBusExports = {
    noOpEventBus: NoOpEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpEventBusAdapter}.
 *
 * @returns A provider factory exposing the `noOpEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/no-op-event-bus-adapter"`
 * @group Implementations
 */
export function noOpEventBusProvider(): ProviderFactory<NoOpEventBusExports> {
    return (container) => {
        return {
            noOpEventBus: container.registerValue({
                label: NoOpEventBusAdapter.name,
                value: new NoOpEventBusAdapter(),
            }),
        };
    };
}
