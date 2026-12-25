import { TimeoutResilienceError } from "@/resilience/impl/core/resilience.errors.js";
import { TO_MILLISECONDS } from "@/time-span/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Information passed to the {@link OnTimeout} callback when the timeout expires.
 */
export type OnTimeoutData<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * The configured time limit that was exceeded.
     */
    waitTime: TimeSpan;
    /**
     * The arguments passed to the wrapped function.
     */
    args: TParameters;
};

/**
 * Callback invoked with {@link OnTimeoutData} when the timeout expires.
 *
 * The callback is awaited before {@link TimeoutResilienceError} is thrown. Errors thrown by the callback are ignored.
 */
export type OnTimeout<TParameters extends Array<unknown> = Array<unknown>> = Invocable<
    [data: OnTimeoutData<TParameters>]
>;

/**
 * Lifecycle callbacks for the `timeout` middleware.
 * Invoked after the timeout elapses and before the rejection is propagated.
 */
export type TimeoutCallbacks<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * Callback {@link Invocable | `Invocable`} that will be called before the timeout occurs.
     */
    onTimeout?: OnTimeout<TParameters>;
};

/**
 * Configuration for the `timeout` resilience middleware.
 * Rejects if the middleware result does not complete within the specified time; it does not cancel or abort next().
 */
export type TimeoutSettings<TParameters extends Array<unknown> = Array<unknown>> =
    TimeoutCallbacks<TParameters> & {
        /**
         * The maximum time to wait before automatically aborting the executing function.
         *
         * @default
         * ```ts
         * import { TimeSpan } from "eridu-tech/time-span";
         *
         * TimeSpan.fromSeconds(2)
         * ```
         */
        waitTime?: ITimeSpan;
    };

/**
 * The `timeout` middleware automatically cancels functions after a specified time period, throwing an error when aborted.
 *
 *
 *
 * @throws {TimeoutResilienceError}
 */
export function timeout<TParameters extends Array<unknown>, TReturn>(
    settings: NoInfer<TimeoutSettings<TParameters>> = {},
): MiddlewareFn<TParameters, Promise<TReturn>> {
    const { waitTime = TimeSpan.fromSeconds(2), onTimeout = () => {} } = settings;
    return async ({ args, next }) => {
        const timeoutError = TimeoutResilienceError.create(TimeSpan.fromTimeSpan(waitTime));
        try {
            let timeoutId = null as ReturnType<typeof setTimeout> | null;
            try {
                const promise = new Promise<never>((_resolve, reject) => {
                    timeoutId = setTimeout(() => {
                        reject(timeoutError);
                    }, waitTime[TO_MILLISECONDS]());
                });
                return await Promise.race([next(), promise]);
            } finally {
                if (timeoutId !== null) {
                    clearTimeout(timeoutId);
                }
            }
        } catch (error: unknown) {
            if (error instanceof TimeoutResilienceError && error === timeoutError) {
                try {
                    await callInvocable(onTimeout, {
                        args,
                        waitTime: TimeSpan.fromTimeSpan(waitTime),
                    });
                } catch {
                    /* EMPTY */
                }
            }
            throw error;
        }
    };
}
