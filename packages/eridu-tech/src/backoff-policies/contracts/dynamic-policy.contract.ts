import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Backoff settings supplied either directly or resolved dynamically from the error.
 *
 * When a function is used, it receives the error from the failed attempt. Returning `undefined` falls back to the default settings.
 *
 * @typeParam TSettings - The concrete backoff settings type.
 */
export type DynamicBackoffPolicy<TSettings> =
    | TSettings
    | Invocable<[error: unknown], TSettings | undefined>;
