/**
 * @module Serde
 */

import { NoOpSerde } from "@/serde/implementations/adapters/no-op-serde/no-op-serde.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSerdeProvider}.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 *
 * IMPORT_PATH: `"eridu-tech/serde/no-op-serde"`
 * @group Serde
 */
export type NoOpSerdeExports<TSerializedValue = unknown> = {
    noOpSerde: NoOpSerde<TSerializedValue>;
};

/**
 * Creates a provider factory that registers a {@link NoOpSerde}.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 * @returns A provider factory exposing the `noOpSerde` token.
 *
 * IMPORT_PATH: `"eridu-tech/serde/no-op-serde"`
 * @group Serde
 */
export function noOpSerdeProvider<
    TSerializedValue = unknown,
>(): ProviderFactory<NoOpSerdeExports<TSerializedValue>> {
    return (container) => {
        return {
            noOpSerde: container.registerValue({
                label: NoOpSerde.name,
                value: new NoOpSerde<TSerializedValue>(),
            }),
        };
    };
}
