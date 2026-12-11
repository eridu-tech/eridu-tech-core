/**
 * @module DI
 */

import { isPromiseLike } from "@/utilities/_module-exports.js";

import type { AwaitedDeps, Deps } from "@/di/contracts/_module-exports.js";

/**
 * Awaits every promise in `deps` and returns the resolved record.
 *
 * Use it in a service factory that depends on at least one promise, so the
 * factory body receives plain values instead of promises.
 *
 * @typeParam TDeps - The dependency record, which may hold promises.
 * @param deps - The dependencies to resolve.
 * @returns A copy of `deps` with every promise value awaited.
 *
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Derivables
 */
export async function awaitDeps<TDeps extends Deps>(
    deps: TDeps,
): Promise<AwaitedDeps<TDeps>> {
    const promises = Object.entries(deps).map(([key, value]) => {
        if (isPromiseLike(value)) {
            return value.then(
                (resolvedValue: unknown) => [key, resolvedValue] as const,
            );
        }

        return [key, value] as const;
    });

    // eslint-disable-next-line @typescript-eslint/await-thenable
    const values = await Promise.all(promises);

    return Object.fromEntries(values) as AwaitedDeps<TDeps>;
}
