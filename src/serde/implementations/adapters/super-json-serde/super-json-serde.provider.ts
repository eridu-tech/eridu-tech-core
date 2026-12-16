/**
 * @module Serde
 */

import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/super-json-serde.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link superJsonSerdeProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/serde/super-json-serde"`
 * @group Serde
 */
export type SuperJsonSerdeProviderSettings = EnhancerSetting<SuperJsonSerde>;

/**
 * The tokens exposed by {@link superJsonSerdeProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/serde/super-json-serde"`
 * @group Serde
 */
export type SuperJsonSerdeExports = {
    superJsonSerde: SuperJsonSerde;
};

/**
 * Creates a provider factory that registers a {@link SuperJsonSerde}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `superJsonSerde` token.
 *
 * IMPORT_PATH: `"eridu-tech/serde/super-json-serde"`
 * @group Serde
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
