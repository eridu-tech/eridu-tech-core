import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/super-json-serde.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link superJsonSerdeProvider}.
 */
export type SuperJsonSerdeProviderSettings = EnhancerSetting<SuperJsonSerdeAdapter>;

/**
 * The tokens exposed by {@link superJsonSerdeProvider}.
 */
export type SuperJsonSerdeExports = {
    /** The {@link SuperJsonSerdeAdapter} registered under the `superJsonSerde` token. */
    superJsonSerde: SuperJsonSerdeAdapter;
};

/**
 * Creates a provider factory that registers a {@link SuperJsonSerdeAdapter}.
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
                label: SuperJsonSerdeAdapter.name,
                enhance: settings.enhance,
                value: new SuperJsonSerdeAdapter(),
            }),
        };
    };
}
