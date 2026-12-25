import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Computes the delay before the next retry attempt.
 *
 * @param attempt - The retry attempt index starting at `0`.
 * @param error - The error raised by the failed attempt.
 * @returns The duration to wait before retrying.
 */
export type BackoffPolicy = Invocable<[attempt: number, error: unknown], ITimeSpan>;
