/**
 * @module BackoffPolicy
 */

import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/backoff-policies/contracts"`
 * @group Contracts
 */
export type DynamicBackoffPolicy<TSettings> =
    | TSettings
    | Invocable<[error: unknown], TSettings | undefined>;
