/**
 * @module Utilities
 */

import type { InvocableFn } from "@/utilities/impl/core/functions/invocable.js";

/**
 * Settings for a proxy that resolves a target through a callback.
 *
 * @template TResolver - The resolved target returned by `get`.
 *
 * IMPORT_PATH: `"eridu-tech/utilities"`
 */
export type ProxyResolverSettings<TResolver> = {
    /** Returns the resolver to delegate to. */
    get: InvocableFn<[], TResolver>;
};
