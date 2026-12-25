import type { ICircuitBreaker } from "@/circuit-breaker/contracts/circuit-breaker.contract.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { ErrorPolicySettings } from "@/utilities/impl/core/_module-exports.js";

/**
 *
 *
 */
export const CIRCUIT_BREAKER_TRIGGER = {
    ONLY_ERROR: "ONLY_ERROR",
    ONLY_SLOW_CALL: "ONLY_SLOW_CALL",
    BOTH: "BOTH",
} as const;

/**
 * Conditions that count as a failure for a circuit breaker.
 *
 * The values come from {@link CIRCUIT_BREAKER_TRIGGER}.
 */
export type CircuitBreakerTrigger =
    (typeof CIRCUIT_BREAKER_TRIGGER)[keyof typeof CIRCUIT_BREAKER_TRIGGER];

/**
 * Configuration settings for creating a circuit breaker instance through the factory.
 */
export type CircuitBreakerFactoryCreateSettings = ErrorPolicySettings & {
    /**
     * Specifies what conditions are tracked as failures and trigger state transitions.
     * - `ONLY_ERROR`: Only failed invocations count as failures
     * - `ONLY_SLOW_CALL`: Only slow invocations count as failures
     * - `BOTH`: Both errors and slow calls count as failures
     */
    trigger?: CircuitBreakerTrigger;

    /**
     * Threshold for determining if an invocation is considered "slow".
     * Any invocation exceeding this duration will be marked as a slow call if tracking is enabled via the `trigger` setting.
     * Only relevant when `trigger` is `ONLY_SLOW_CALL` or `BOTH`.
     */
    slowCallTime?: ITimeSpan;
};

/**
 * Contract for a factory that creates {@link ICircuitBreaker} instances.
 *
 * Circuit breakers created with the same key share failure tracking in the underlying adapter.
 */
export type ICircuitBreakerFactory = {
    /**
     * The `create` method is used to create an instance of {@link ICircuitBreaker | `ICircuitBreaker`}.
     */
    create(key: string, settings?: CircuitBreakerFactoryCreateSettings): ICircuitBreaker;

    /**
     * Removes every circuit breaker entry.
     */
    clear(): Promise<void>;
};
