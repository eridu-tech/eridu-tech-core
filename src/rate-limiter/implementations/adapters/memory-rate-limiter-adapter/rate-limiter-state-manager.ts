/**
 * @module RateLimiter
 */

import { RATE_LIMITER_STATE } from "@/rate-limiter/contracts/_module-exports.js";

import type { BackoffPolicy } from "@/backoff-policies/contracts/_module.js";
import type { AllRateLimiterState } from "@/rate-limiter/contracts/_module-exports.js";
import type { InternalRateLimiterPolicy } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/internal-rate-limiter-policy.js";

/**
 * @internal
 */
export class RateLimiterStateManager<TMetrics = unknown> {
    readonly #rateLimiterPolicy: InternalRateLimiterPolicy<TMetrics>;
    readonly #backoffPolicy: BackoffPolicy;

    constructor(
        rateLimiterPolicy: InternalRateLimiterPolicy<TMetrics>,
        backoffPolicy: BackoffPolicy,
    ) {
        this.#rateLimiterPolicy = rateLimiterPolicy;
        this.#backoffPolicy = backoffPolicy;
    }

    updateState =
        (limit: number, currentDate: Date) =>
        (
            currentState: AllRateLimiterState<TMetrics>,
        ): AllRateLimiterState<TMetrics> => {
            if (currentState.type === RATE_LIMITER_STATE.ALLOWED) {
                return this.#rateLimiterPolicy.whenAllowed(
                    currentState,
                    limit,
                    currentDate,
                );
            }
            return this.#rateLimiterPolicy.whenBlocked(currentState, {
                currentDate,
                backoffPolicy: this.#backoffPolicy,
            });
        };

    track =
        (currentDate: Date) =>
        (
            currentState: AllRateLimiterState<TMetrics>,
        ): AllRateLimiterState<TMetrics> => {
            if (currentState.type === RATE_LIMITER_STATE.ALLOWED) {
                return this.#rateLimiterPolicy.trackWhenAllowed(
                    currentState,
                    currentDate,
                );
            }

            return this.#rateLimiterPolicy.trackWhenBlocked(currentState);
        };
}
