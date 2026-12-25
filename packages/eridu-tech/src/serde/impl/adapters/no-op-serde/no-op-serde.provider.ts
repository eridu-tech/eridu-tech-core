import { NoOpSerde } from "@/serde/impl/adapters/no-op-serde/no-op-serde.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSerdeProvider}.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 */
export type NoOpSerdeExports<TSerializedValue = unknown> = {
    /** The {@link NoOpSerde} registered under the `noOpSerde` token. */
    noOpSerde: NoOpSerde<TSerializedValue>;
};

/**
 * Creates a provider factory that registers a {@link NoOpSerde}.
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
                label: NoOpSerde.name,
                value: new NoOpSerde<TSerializedValue>(),
            }),
        };
    };
}
