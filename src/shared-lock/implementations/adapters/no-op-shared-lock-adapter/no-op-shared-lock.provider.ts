/**
 * @module SharedLock
 */

import { NoOpSharedLockAdapter } from "@/shared-lock/implementations/adapters/no-op-shared-lock-adapter/no-op-shared-lock-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpSharedLockProvider}.
 *
 * @group Implementations
 */
export type NoOpSharedLockExports = {
    noOpSharedLock: NoOpSharedLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpSharedLockAdapter}.
 *
 * @returns A provider factory exposing the `noOpSharedLock` token.
 *
 * @group Implementations
 */
export function noOpSharedLockProvider(): ProviderFactory<NoOpSharedLockExports> {
    return (container) => {
        return {
            noOpSharedLock: container.registerValue({
                label: NoOpSharedLockAdapter.name,
                value: new NoOpSharedLockAdapter(),
            }),
        };
    };
}
