import { RetryIntervalResilienceError } from "@/resilience/impl/core/resilience.errors.js";
import {
    handleOnExecutionAttempt,
    handleOnRetryDelay,
} from "@/resilience/impl/core/retry/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import {
    callErrorPolicyOnThrow,
    callErrorPolicyOnValue,
    delay,
    UnexpectedError,
} from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn, NextFn } from "@/middleware/contracts/_module-exports.js";
import type {
    OnExecutionAttempt,
    OnRetryDelay,
    RetryCallbacks,
} from "@/resilience/impl/core/retry/_module.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { ErrorPolicy, ErrorPolicySettings } from "@/utilities/impl/core/_module-exports.js";

/**
 * Configuration for the `retryInterval` resilience middleware.
 * Retries the wrapped function at a fixed interval until the total time limit is reached.
 * Supports lifecycle callbacks and error policy filtering.
 */
export type RetryIntervalSettings<TParameters extends Array<unknown> = Array<unknown>> =
    RetryCallbacks<TParameters> &
        ErrorPolicySettings & {
            /**
             * The total amount of time during which attempts are retried.
             */
            time: ITimeSpan;
            /**
             * The delay between failed attempts.
             */
            interval: ITimeSpan;

            /**
             * If true last error will be thrown otherwise an {@link RetryIntervalResilienceError | `RetryIntervalResilienceError`} will be thrown.
             *
             * @default false
             */
            throwLastError?: boolean;
        };

/**
 * @internal
 */
type HandleWhenReturnSettings<TParameters extends Array<unknown>, TReturn> = {
    onExecutionAttempt: OnExecutionAttempt<TParameters>;
    attempt: number;
    args: TParameters;
    next: NextFn<TParameters, TReturn>;
    errorPolicy: ErrorPolicy | undefined;
    intervalAsTimeSpan: TimeSpan;
    endDate: Date;
    onRetryDelay: OnRetryDelay<TParameters>;
    allErrors: Array<unknown>;
};

/**
 * @internal
 */
async function handleWhenReturn<TParameters extends Array<unknown>, TReturn>(
    settings: HandleWhenReturnSettings<TParameters, Promise<TReturn>>,
): Promise<
    | {
          type: "break";
      }
    | {
          type: "return";
          value: TReturn;
      }
    | {
          type: "end";
      }
> {
    const {
        onExecutionAttempt,
        attempt,
        args,
        next,
        errorPolicy,
        intervalAsTimeSpan,
        endDate,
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
        return {
            type: "return",
            value,
        };
    }
    // Handle retrying if an false is returned
    allErrors.push(value);

    handleOnRetryDelay({
        onRetryDelay,
        error: value,
        waitTime: intervalAsTimeSpan,
        attempt,
        args,
    });

    const remainingAfterValue = endDate.getTime() - Date.now();
    if (remainingAfterValue <= 0) {
        return {
            type: "break",
        };
    }
    await delay(intervalAsTimeSpan);
    return {
        type: "end",
    };
}

/**
 * @internal
 */
type HandleWhenThrowSettings<TParameters extends Array<unknown>> = {
    allErrors: Array<unknown>;
    error: unknown;
    errorPolicy: ErrorPolicy | undefined;
    onRetryDelay: OnRetryDelay<TParameters>;
    intervalAsTimeSpan: TimeSpan;
    attempt: number;
    args: TParameters;
    endDate: Date;
};

/**
 * @internal
 */
async function handleWhenThrow<TParameters extends Array<unknown>>(
    settings: HandleWhenThrowSettings<TParameters>,
): Promise<boolean> {
    const {
        allErrors,
        error,
        errorPolicy,
        onRetryDelay,
        intervalAsTimeSpan,
        attempt,
        args,
        endDate,
    } = settings;

    if (await callErrorPolicyOnThrow(errorPolicy, error)) {
        allErrors.push(error);
    } else {
        throw error;
    }

    handleOnRetryDelay({
        onRetryDelay,
        error,
        waitTime: intervalAsTimeSpan,
        attempt,
        args,
    });

    const remainingAfterValue = endDate.getTime() - Date.now();
    if (remainingAfterValue <= 0) {
        return true;
    }
    await delay(intervalAsTimeSpan);
    return false;
}

/**
 * @internal
 */
type ThrowErrorsSettings = {
    allErrors: Array<unknown>;
    throwLastError: boolean;
    attempt: number;
    timeAsTimeSpan: TimeSpan;
    intervalAsTimeSpan: TimeSpan;
};

/**
 * @internal
 */
function throwErrors(settings: ThrowErrorsSettings): never {
    const { allErrors, throwLastError, attempt, timeAsTimeSpan, intervalAsTimeSpan } = settings;
    if (allErrors.length !== 0 && !throwLastError) {
        throw RetryIntervalResilienceError.create(
            allErrors,
            attempt - 1,
            timeAsTimeSpan,
            intervalAsTimeSpan,
        );
    }
    if (allErrors.length !== 0 && throwLastError) {
        throw allErrors.at(-1);
    }
    throw UnexpectedError.create(
        "retryInterval middleware reached an unreachble state, this is a bug please file issue on github.",
    );
}

/**
 *
 *
 * @throws {RetryIntervalResilienceError}
 */
export function retryInterval<TParameters extends Array<unknown>, TReturn>(
    settings: RetryIntervalSettings<TParameters>,
): MiddlewareFn<TParameters, Promise<TReturn>> {
    const {
        time,
        interval,
        errorPolicy,
        onRetryDelay = () => {},
        onExecutionAttempt = () => {},
        throwLastError = false,
    } = settings;

    const timeAsTimeSpan = TimeSpan.fromTimeSpan(time);
    const intervalAsTimeSpan = TimeSpan.fromTimeSpan(interval);

    return async ({ args, next }) => {
        const endDate = timeAsTimeSpan.toEndDate();
        const allErrors: Array<unknown> = [];
        let attempt = 1;
        while (endDate.getTime() > new Date().getTime()) {
            try {
                const result = await handleWhenReturn({
                    onExecutionAttempt,
                    attempt,
                    args,
                    next,
                    errorPolicy,
                    intervalAsTimeSpan,
                    endDate,
                    onRetryDelay,
                    allErrors,
                });
                if (result.type === "return") {
                    return result.value;
                }
                if (result.type === "break") {
                    break;
                }
            } catch (error: unknown) {
                if (
                    await handleWhenThrow({
                        allErrors,
                        error,
                        errorPolicy,
                        onRetryDelay,
                        intervalAsTimeSpan,
                        attempt,
                        args,
                        endDate,
                    })
                ) {
                    break;
                }
            } finally {
                attempt++;
            }
        }

        throwErrors({
            allErrors,
            throwLastError,
            attempt,
            timeAsTimeSpan,
            intervalAsTimeSpan,
        });
    };
}
