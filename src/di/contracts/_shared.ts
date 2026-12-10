/**
 * @module DI
 */

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Identifies a service in the container.
 *
 * Tokens are required by default; use {@link optionalDiToken} for an optional
 * token.
 *
 * @typeParam TService - The type of the service the token resolves to.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type DiToken<TService = unknown> = ContextToken<TService> & {
    /**
     * Whether the token may resolve to `null`.
     *
     * Set to `true` by {@link optionalDiToken}.
     */
    readonly optional: boolean;
};

/**
 * A record of dependency names mapped to their resolved service types.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type Deps = Partial<Record<string, unknown>>;

/**
 * Creates a service instance from its resolved dependencies.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceFactory<
    TService = unknown,
    TDeps extends Deps = Deps,
> = Invocable<[deps: TDeps], TService>;

/**
 * Maps a dependency record to the tokens used to resolve each dependency.
 *
 * @typeParam TDeps - The dependency record.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ToTokenDeps<TDeps extends Deps = Deps> = {
    [K in keyof TDeps]: DiToken<TDeps[K]>;
};
