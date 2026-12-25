import { SuperJsonSerde } from "@/serde/impl/adapters/super-json-serde/super-json-serde.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link superJsonSerdeProvider}.
 */
export type SuperJsonSerdeProviderSettings = EnhancerSetting<SuperJsonSerde>;

/**
 * The tokens exposed by {@link superJsonSerdeProvider}.
 */
export type SuperJsonSerdeExports = {
    /** The {@link SuperJsonSerde} registered under the `superJsonSerde` token. */
    superJsonSerde: SuperJsonSerde;
};

/**
 * Creates a provider factory that registers a {@link SuperJsonSerde}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `superJsonSerde` token.
 */
export function superJsonSerdeProvider(
    settings: SuperJsonSerdeProviderSettings = {},
): ProviderFactory<SuperJsonSerdeExports> {
    return (container) => {
        return {
            superJsonSerde: container.registerValue({
                label: SuperJsonSerde.name,
                enhance: settings.enhance,
                value: new SuperJsonSerde(),
            }),
        };
    };
}
