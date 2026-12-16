/**
 * @module Lock
 */

import { ToLockAdapter } from "@/lock/implementations/adapters/to-lock-adapter/to-lock-adapter.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Settings for {@link toLockProvider}.
 *
 * The `sharedLockAdapter` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/lock/to-lock-adapter"`
 * @group Implementations
 */
export type ToLockProviderSettings = EnhancerSetting<ToLockAdapter> & {
    sharedLockAdapter: DiToken<ISharedLockAdapter>;
};

/**
 * The tokens exposed by {@link toLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/to-lock-adapter"`
 * @group Implementations
 */
export type ToLockExports = {
    toLock: ToLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link ToLockAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `toLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/to-lock-adapter"`
 * @group Implementations
 */
export function toLockProvider(
    settings: ToLockProviderSettings,
): ProviderFactory<ToLockExports> {
    const { sharedLockAdapter, enhance } = settings;
    return (container) => {
        return {
            toLock: container.registerFactory({
                label: ToLockAdapter.name,
                enhance,
                deps: {
                    sharedLockAdapter,
                },
                factory: (deps) => {
                    return new ToLockAdapter(deps.sharedLockAdapter);
                },
            }),
        };
    };
}
