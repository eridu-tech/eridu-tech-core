/**
 * @module Lock
 */

import { ToLockAdapter } from "@/lock/implementations/adapters/to-lock-adapter/to-lock-adapter.js";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Settings for {@link toLockProvider}.
 *
 * The `sharedLockAdapter` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type ToLockProviderSettings = WithTokenDeps<
    {
        sharedLockAdapter: ISharedLockAdapter;
    },
    "sharedLockAdapter"
>;

/**
 * The tokens exposed by {@link toLockProvider}.
 *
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
 * @group Implementations
 */
export function toLockProvider(
    settings: ToLockProviderSettings,
): ProviderFactory<ToLockExports> {
    const { sharedLockAdapter } = settings;
    return (container) => {
        return {
            toLock: container.registerFactory({
                label: ToLockAdapter.name,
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
