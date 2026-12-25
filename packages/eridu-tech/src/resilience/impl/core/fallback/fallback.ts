import {
    callErrorPolicyOnValue,
    resolveAsyncLazyable,
    callInvocable,
    callErrorPolicyOnThrow,
} from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type {
    Invocable,
    AsyncLazyable,
    ErrorPolicySettings,
} from "@/utilities/impl/core/_module-exports.js";

/**
 * Information passed to the {@link OnFallback} callback when the fallback value is returned.
 */
export type OnFallbackData<
    TParameters extends Array<unknown> = Array<unknown>,
    TFallbackValue = unknown,
> = {
    /**
     * The thrown error or the return value treated as an error by the error policy.
     */
    error: unknown;
    /**
     * The resolved fallback value that will be returned to the caller.
     */
    fallbackValue: TFallbackValue;
    /**
     * The arguments passed to the wrapped function.
     */
    args: TParameters;
};

/**
 * Callback invoked with {@link OnFallbackData} when the fallback value is returned.
 *
 * The callback runs without blocking the fallback result. Errors thrown by the callback are logged with `console.error`.
 */
export type OnFallback<
    TParameters extends Array<unknown> = Array<unknown>,
    TFallbackValue = unknown,
> = Invocable<[data: OnFallbackData<TParameters, TFallbackValue>]>;

/**
 * Lifecycle callbacks for the `fallback` middleware.
 * Called when the fallback value is about to be returned instead of the original result.
 */
export type FallbackCallbacks<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = {
    /**
     * Callback {@link Invocable | `Invocable`} that will be called before fallback value is returned.
     */
    onFallback?: OnFallback<TParameters, TReturn>;
};

/**
 * Configuration for the `fallback` resilience middleware.
 * Returns a default value when the wrapped function throws or returns a value matching the error policy.
 * Supports error-policy filtering to only catch specific errors.
 */
export type FallbackSettings<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = FallbackCallbacks<TParameters, TReturn> &
    ErrorPolicySettings & {
        /**
         * The value returned when the wrapped function throws or fails the error policy.
         *
         * A function is invoked each time a fallback occurs, so each fallback can produce a fresh value.
         */
        fallbackValue: AsyncLazyable<TReturn>;
    };

/**
 *
 *
 */
export function fallback<TParameters extends Array<unknown>, TReturn>(
    settings: NoInfer<FallbackSettings<TParameters, TReturn>>,
): MiddlewareFn<TParameters, Promise<TReturn>> {
    const { fallbackValue, errorPolicy, onFallback = () => {} } = settings;
    return async ({ args, next }) => {
        try {
            const value = await next();

            if (!callErrorPolicyOnValue(errorPolicy, value)) {
                return value;
            }

            const resolvedFallbackValue = await resolveAsyncLazyable(fallbackValue);
            try {
                void (async () => {
                    try {
                        await callInvocable(onFallback, {
                            error: value,
                            fallbackValue: resolvedFallbackValue,
                            args,
                        });
                    } catch (error: unknown) {
                        console.error("Error occurred in onFallback callback:", error);
                    }
                })();
            } catch {
                /* EMPTY */
            }
            return resolvedFallbackValue;

            // Handle fallback value if an error is thrown
        } catch (error: unknown) {
            if (!(await callErrorPolicyOnThrow(errorPolicy, error))) {
                throw error;
            }
            const resolvedFallbackValue = await resolveAsyncLazyable(fallbackValue);
            try {
                void (async () => {
                    try {
                        await callInvocable(onFallback, {
                            error,
                            fallbackValue: resolvedFallbackValue as TReturn,
                            args,
                        });
                    } catch (error_: unknown) {
                        console.error("Error occurred in onFallback callback:", error_);
                    }
                })();
            } catch {
                /* EMPTY */
            }
            return resolvedFallbackValue;
        }
    };
}
