import { NoOpSerdeAdapter } from "@/serde/impl/adapters/no-op-serde-adapter/no-op-serde.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSerdeProvider}.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 */
export type NoOpSerdeExports<TSerializedValue = unknown> = {
    /** The {@link NoOpSerdeAdapter} registered under the `noOpSerde` token. */
    noOpSerde: NoOpSerdeAdapter<TSerializedValue>;
};

/**
 * Creates a provider factory that registers a {@link NoOpSerdeAdapter}.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 * @returns A provider factory exposing the `noOpSerde` token.
 */
export function noOpSerdeProvider<TSerializedValue = unknown>(): ProviderFactory<
    NoOpSerdeExports<TSerializedValue>
> {
    return (container) => {
        return {
            noOpSerde: container.registerValue({
                label: NoOpSerdeAdapter.name,
                value: new NoOpSerdeAdapter<TSerializedValue>(),
            }),
        };
    };
}
