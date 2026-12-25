import { exponentialBackoff } from "@/backoff-policies/impl/core/_module-exports.js";
import { RetryResilienceError } from "@/resilience/impl/core/resilience.errors.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import {
    callInvocable,
    callErrorPolicyOnValue,
    delay,
    callErrorPolicyOnThrow,
    UnexpectedError,
    optionSome,
    optionNone,
} from "@/utilities/impl/core/_module-exports.js";

import type { BackoffPolicy } from "@/backoff-policies/contracts/_module-exports.js";
import type { MiddlewareFn, NextFn } from "@/middleware/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    Invocable,
    ErrorPolicySettings,
    ErrorPolicy,
    Option,
} from "@/utilities/impl/core/_module-exports.js";

/**
 * Information passed to the {@link OnExecutionAttempt} callback before each attempt.
 */
export type OnRetryAttemptData<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * The index of the attempt about to run, starting at `1`.
     */
    attempt: number;
    /**
     * The arguments passed to the wrapped function.
     */
    args: TParameters;
};

/**
 * Callback invoked before each execution attempt of the wrapped function.
 *
 * The callback runs without blocking the attempt. Errors thrown by the callback are logged with `console.error`.
 */
export type OnExecutionAttempt<TParameters extends Array<unknown> = Array<unknown>> = Invocable<
    [data: OnRetryAttemptData<TParameters>]
>;

/**
 * Information passed to the {@link OnRetryDelay} callback after a failed attempt.
 */
export type OnRetryDelayData<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * The thrown error or the return value treated as an error by the error policy.
     */
    error: unknown;
    /**
     * The index of the attempt that just failed, starting at `1`.
     */
    attempt: number;
    /**
     * The delay computed before the next attempt.
     */
    waitTime: TimeSpan;
    /**
     * The arguments passed to the wrapped function.
     */
    args: TParameters;
};

/**
 * Callback invoked with {@link OnRetryDelayData} after a failed attempt.
 *
 * The callback runs without blocking the retry. Errors thrown by the callback are logged with `console.error`.
 */
export type OnRetryDelay<TParameters extends Array<unknown> = Array<unknown>> = Invocable<
    [data: OnRetryDelayData<TParameters>]
>;

/**
 * Lifecycle callbacks for the `retry` middleware.
 * Invoked at key points during retry attempts: before execution and before the delay.
 */
export type RetryCallbacks<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * Callback {@link Invocable | `Invocable`} that will be called before execution attempt.
     */
    onExecutionAttempt?: OnExecutionAttempt<TParameters>;

    /**
     * Callback {@link Invocable | `Invocable`} that will be called before the retry delay starts.
     */
    onRetryDelay?: OnRetryDelay<TParameters>;
};

/**
 * Configuration for the `retry` resilience middleware.
 * Retries the wrapped function up to a maximum number of attempts.
 * Supports configurable backoff policies and lifecycle callbacks.
 */
export type RetrySettings<TParameters extends Array<unknown> = Array<unknown>> =
    RetryCallbacks<TParameters> &
        ErrorPolicySettings & {
            /**
             * You can decide maximal times you can retry.
             * @default 4
             */
            maxAttempts?: number;

            /**
             * Computes the delay before each retry. The policy is called with the failed attempt number starting at `1` and the error or return value treated as an error by the error policy. The policy is only called when another attempt will run.
             *
             * @default
             * ```ts
             * import { exponentialBackoff } from "eridu-tech/backoff-policies";
             *
             * exponentialBackoff();
             * ```
             */
            backoffPolicy?: BackoffPolicy;

            /**
             * If true last error will be thrown otherwise an {@link RetryResilienceError | `RetryResilienceError`} will be thrown.
             *
             * @default false
             */
            throwLastError?: boolean;
        };

/**
 * @internal
 */
export type HandleOnExecutionAttemptSettings<TParameters extends Array<unknown>> = {
    onExecutionAttempt: OnExecutionAttempt<TParameters>;
    attempt: number;
    args: TParameters;
};

/**
 * @internal
 */
export function handleOnExecutionAttempt<TParameters extends Array<unknown>>(
    settings: HandleOnExecutionAttemptSettings<TParameters>,
): void {
    const { attempt, args, onExecutionAttempt } = settings;
    void (async () => {
        try {
            await callInvocable(onExecutionAttempt, {
                attempt,
                args,
            });
        } catch (error: unknown) {
            console.error("Error occurred in onExecutionAttempt callback:", error);
        }
    })();
}

/**
 * @internal
 */
export type HandleOnRetryDelaySettings<TParameters extends Array<unknown>> = {
    onRetryDelay: OnRetryDelay<TParameters>;
    error: unknown;
    waitTime: ITimeSpan;
    attempt: number;
    args: TParameters;
};

/**
 * @internal
 */
export function handleOnRetryDelay<TParameters extends Array<unknown>>(
    settings: HandleOnRetryDelaySettings<TParameters>,
): void {
    const { onRetryDelay, error, waitTime, attempt, args } = settings;
    void (async () => {
        try {
            await callInvocable(onRetryDelay, {
                error,
                waitTime: TimeSpan.fromTimeSpan(waitTime),
                attempt,
                args,
            });
        } catch (error_: unknown) {
            console.error("Error occurred in onRetryDelay callback:", error_);
        }
    })();
}

/**
 * @internal
 */
type HandleWhenReturnSettings<TParameters extends Array<unknown>, TReturn> = {
    onExecutionAttempt: OnExecutionAttempt<TParameters>;
    attempt: number;
    args: TParameters;
    next: NextFn<TParameters, TReturn>;
    errorPolicy: ErrorPolicy | undefined;
    maxAttempts: number;
    backoffPolicy: BackoffPolicy;
    onRetryDelay: OnRetryDelay<TParameters>;
    allErrors: Array<unknown>;
};

/**
 * @internal
 */
async function handleWhenReturn<TParameters extends Array<unknown>, TReturn>(
    settings: HandleWhenReturnSettings<TParameters, Promise<TReturn>>,
): Promise<Option<TReturn>> {
    const {
        onExecutionAttempt,
        attempt,
        args,
        next,
        errorPolicy,
        maxAttempts,
        backoffPolicy,
        onRetryDelay,
        allErrors,
    } = settings;

    handleOnExecutionAttempt({
        onExecutionAttempt,
        attempt,
        args,
    });
    const value = await next();

    if (!callErrorPolicyOnValue(errorPolicy, value)) {
        return optionSome(value);
    }
    // Handle retrying if an false is returned
    allErrors.push(value);

    // Only sleep if there will actually be a next attempt
    if (attempt < maxAttempts) {
        const waitTime = callInvocable(backoffPolicy, attempt, value);
        handleOnRetryDelay({
            onRetryDelay,
            error: value,
            waitTime,
            attempt,
            args,
        });
        await delay(waitTime);
    }
    return optionNone();
}

/**
 * @internal
 */
type HandleWhenThrowSettings<TParameters extends Array<unknown>> = {
    errorPolicy: ErrorPolicy | undefined;
    error: unknown;
    allErrors: Array<unknown>;
    attempt: number;
    maxAttempts: number;
    backoffPolicy: BackoffPolicy;
    onRetryDelay: OnRetryDelay<TParameters>;
    args: TParameters;
};

/**
 * @internal
 */
async function handleWhenThrow<TParameters extends Array<unknown>>(
    settings: HandleWhenThrowSettings<TParameters>,
): Promise<void> {
    const {
        error,
        allErrors,
        attempt,
        maxAttempts,
        backoffPolicy,
        onRetryDelay,
        errorPolicy,
        args,
    } = settings;
    if (await callErrorPolicyOnThrow(errorPolicy, error)) {
        allErrors.push(error);
    } else {
        throw error;
    }

    // Only sleep if there will actually be a next attempt
    if (attempt < maxAttempts) {
        const waitTime = callInvocable(backoffPolicy, attempt, error);

        handleOnRetryDelay({
            onRetryDelay,
            error,
            waitTime,
            attempt,
            args,
        });
        await delay(waitTime);
    }
}

/**
 * @internal
 */
type ThrowErrorsSettings = {
    allErrors: Array<unknown>;
    throwLastError: boolean;
    maxAttempts: number;
};

/**
 * @internal
 */
function throwErrors(settings: ThrowErrorsSettings): never {
    const { allErrors, throwLastError, maxAttempts } = settings;
    if (allErrors.length !== 0 && !throwLastError) {
        throw RetryResilienceError.create(allErrors, maxAttempts);
    }
    if (allErrors.length !== 0 && throwLastError) {
        throw allErrors.at(-1);
    }
    throw UnexpectedError.create(
        "retry middleware reached an unreachble state, this is a bug please file issue on github.",
    );
}

/**
 * IMPORT_PATH: `eridu-tech/resilience`
 *
 * @throws {RetryResilienceError}
 */
export function retry<TParameters extends Array<unknown>, TReturn>(
    settings: NoInfer<RetrySettings<TParameters>> = {},
): MiddlewareFn<TParameters, Promise<TReturn>> {
    const {
        maxAttempts = 4,
        backoffPolicy = exponentialBackoff(),
        errorPolicy,
        onRetryDelay = () => {},
        onExecutionAttempt = () => {},
        throwLastError = false,
    } = settings;
    if (maxAttempts < 1) {
        throw new TypeError("RetrySettings.maxAttempts cannot be smaller than 1");
    }

    return async ({ args, next }) => {
        const allErrors: Array<unknown> = [];
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const result = await handleWhenReturn({
                    onExecutionAttempt,
                    attempt,
                    args,
                    next,
                    errorPolicy,
                    maxAttempts,
                    backoffPolicy,
                    onRetryDelay,
                    allErrors,
                });
                if (result.type === "some") {
                    return result.value;
                }
            } catch (error: unknown) {
                await handleWhenThrow({
                    error,
                    allErrors,
                    attempt,
                    maxAttempts,
                    backoffPolicy,
                    onRetryDelay,
                    errorPolicy,
                    args,
                });
            }
        }

        return throwErrors({
            allErrors,
            throwLastError,
            maxAttempts,
        });
    };
}
