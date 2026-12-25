import type { Invocable } from "@/utilities/impl/core/functions/invocable.js";

/**
 * Handles a background promise without blocking the caller.
 * Used by async tracking features such as circuit breaker `enableAsyncTracking`. The promise result is ignored.
 */
export type WaitUntil = Invocable<[promise: PromiseLike<unknown>], void>;
