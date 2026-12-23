/**
 * @module Utilities
 */

import type { InvocableFn } from "@/utilities/impl/core/functions/_module.js";

/**
 * @internal
 */
export type AnyFunction = InvocableFn<Array<never>>;
