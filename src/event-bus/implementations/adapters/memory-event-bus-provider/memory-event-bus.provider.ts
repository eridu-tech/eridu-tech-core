/**
 * @module EventBus
 */

import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MemoryEventBusAdapterSettings } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";

/**
 * Settings for {@link memoryEventBusProvider}.
 *
 * @group Implementations
 */
export type MemoryEventBusProviderSettings = MemoryEventBusAdapterSettings;

/**
 * The tokens exposed by {@link memoryEventBusProvider}.
 *
 * @group Implementations
 */
export type MemoryEventBusExports = {
    memoryEventBus: MemoryEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryEventBusAdapter}.
 *
 * The adapter listeners are removed when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryEventBus` token.
 *
 * @group Implementations
 */
export function memoryEventBusProvider(
    settings: MemoryEventBusProviderSettings = {},
): ProviderFactory<MemoryEventBusExports> {
    return (container) => {
        return {
            memoryEventBus: container.registerValue({
                label: MemoryEventBusAdapter.name,
                value: new MemoryEventBusAdapter(settings),
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
