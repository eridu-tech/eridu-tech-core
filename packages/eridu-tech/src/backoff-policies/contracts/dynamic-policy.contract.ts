import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 *
 *
 */
export type DynamicBackoffPolicy<TSettings> =
    | TSettings
    | Invocable<[error: unknown], TSettings | undefined>;
