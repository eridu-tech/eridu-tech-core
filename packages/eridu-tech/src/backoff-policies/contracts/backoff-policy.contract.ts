import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 *
 *
 */
export type BackoffPolicy = Invocable<[attempt: number, error: unknown], ITimeSpan>;
