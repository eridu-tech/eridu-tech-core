import { callInvocable, isInvocable } from "@/utilities/impl/core/functions/invocable.js";
import { isStandardSchema } from "@/utilities/impl/core/functions/is-standard-schema.js";
import { resolveOneOrMore } from "@/utilities/impl/core/functions/resolve-one-or-more.js";

import type { AnyClass } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/functions/invocable.js";
import type { OneOrMore } from "@/utilities/impl/core/functions/resolve-one-or-more.js";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * Error policy setting that treats `false` return values as errors.
 * When `treatFalseAsError` is true a `false` result is handled as an error by middleware such as `retry` and `fallback`.
 */
export type ErrorPolicyBoolSetting = {
    /**
     * If true will treat false return values as errors.
     * You can use this with `retry` middleware to rerun functions that return false.
     */
    treatFalseAsError: boolean;
};

/**
 * @internal
 */
export function isErrorPolicyBoolSetting(value: unknown): value is ErrorPolicyBoolSetting {
    return (
        typeof value === "object" &&
        value !== null &&
        "treatFalseAsError" in value &&
        typeof value.treatFalseAsError === "boolean"
    );
}

/**
 * The `ErrorPolicy` can be a predicate function, {@link StandardSchemaV1 | `StandardSchemaV1`} and a class.
 */
export type ErrorPolicy<TError = unknown> =
    | Invocable<[error: TError], boolean>
    | StandardSchemaV1<TError>
    | OneOrMore<AnyClass>
    | ErrorPolicyBoolSetting;

/**
 * Shared settings for APIs that decide which errors to handle.
 * Resilience middleware, circuit breakers, and rate limiters extend this type.
 *
 * @template TError - The error type checked by the policy.
 */
export type ErrorPolicySettings<TError = unknown> = {
    /**
     * You can choose what errors you want to retry. By default all erros will be retried.
     *
     * @default
     * ```ts
     * (_error: unknown) => true
     * ```
     */
    errorPolicy?: ErrorPolicy<TError>;
};

/**
 * @internal
 */
export function callErrorPolicyOnValue<TValue = unknown, TError = unknown>(
    errorPolicy: ErrorPolicy<TError> = () => true,
    value: TValue,
): boolean {
    // Will retry if the value is false and the setting treatFalseAsError is true
    const shouldRetry =
        isErrorPolicyBoolSetting(errorPolicy) &&
        typeof value === "boolean" &&
        !value &&
        errorPolicy.treatFalseAsError;
    return shouldRetry;
}

/**
 * @internal
 */
export async function callErrorPolicyOnThrow<TError = unknown>(
    errorPolicy: ErrorPolicy<TError> = () => true,
    error: TError,
): Promise<boolean> {
    if (isInvocable(errorPolicy)) {
        return callInvocable(errorPolicy, error);
    }

    if (isStandardSchema(errorPolicy)) {
        const result = await errorPolicy["~standard"].validate(error);
        return result.issues === undefined;
    }

    // Used only for ensuring correct type without type casting.
    if (isErrorPolicyBoolSetting(errorPolicy)) {
        return false;
    }

    for (const errorClass of resolveOneOrMore(errorPolicy)) {
        if (error instanceof errorClass) {
            return true;
        }
    }

    return false;
}
