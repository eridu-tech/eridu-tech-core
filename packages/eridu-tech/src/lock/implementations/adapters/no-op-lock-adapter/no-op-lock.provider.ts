/**
 * @module Lock
 */

import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/no-op-lock-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpLockProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/lock/no-op-lock-adapter"`
 * @group Implementations
 */
export type NoOpLockExports = {
    noOpLock: NoOpLockAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpLockAdapter}.
 *
 * @returns A provider factory exposing the `noOpLock` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock/no-op-lock-adapter"`
 * @group Implementations
 */
export function noOpLockProvider(): ProviderFactory<NoOpLockExports> {
    return (container) => {
        return {
            noOpLock: container.registerValue({
                label: NoOpLockAdapter.name,
                value: new NoOpLockAdapter(),
            }),
        };
    };
}
