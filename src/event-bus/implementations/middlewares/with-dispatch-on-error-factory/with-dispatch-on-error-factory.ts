/**
 * @module EventBus
 */

import { withOnError } from "@/middleware/implementations/hooks/_module.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    BaseEvent,
    EventToken,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withDispatchOnErrorFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type DispatchOnErrorResolver<TAdapters extends string = string> = {
    /**
     * Selects the event bus used for dispatching.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     * @returns A dispatcher limited to `dispatch`.
     */
    use(adapterName?: TAdapters): Pick<IEventDispatcher, "dispatch">;
};

/**
 * Data passed to the {@link WithDispatchOnErrorSettings.payload} invocable.
 *
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchOnErrorPayloadSettings<
    TParameters extends Array<unknown> = Array<unknown>,
> = {
    /**
     * Arguments passed to the wrapped function.
     */
    args: TParameters;

    /**
     * Error thrown by the wrapped function.
     */
    error: unknown;
};

/**
 * Settings for a middleware created by {@link withDispatchOnErrorFactory}.
 *
 * @typeParam TEvent - Event payload type.
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchOnErrorSettings<
    TEvent extends BaseEvent = BaseEvent,
    TParameters extends Array<unknown> = Array<unknown>,
> = {
    /**
     * Token of the event to dispatch when the wrapped function throws.
     */
    token: EventToken<TEvent>;

    /**
     * Produces the event payload from the wrapped function's arguments and
     * error. Receives {@link WithDispatchOnErrorPayloadSettings} with `args`
     * and `error`. Return `null` to skip dispatching.
     */
    payload: Invocable<
        [settings: WithDispatchOnErrorPayloadSettings<TParameters>],
        TEvent | null
    >;
};

/**
 * Middleware factory that dispatches an event when the wrapped function throws.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchOnError = <
    TEvent extends BaseEvent,
    TParameters extends Array<unknown>,
    TReturn,
>(
    settings: WithDispatchOnErrorSettings<TEvent, TParameters>,
) => MiddlewareFn<TParameters, Promise<TReturn>>;

/**
 * Resolver-facing API returned by {@link withDispatchOnErrorFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchOnErrorResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter used by the returned middleware factory.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     */
    use(adapterName?: TAdapters): WithDispatchOnError;
};

/**
 * Creates a middleware factory that dispatches an event when the wrapped
 * function throws.
 *
 * The payload is produced from the function's `args` and the caught `error`,
 * dispatched, and then the original error is rethrown. Returning `null` skips
 * dispatching.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 * @param eventBusResolver - Resolver used to select the event bus.
 * @returns A {@link WithDispatchOnError} that also exposes `use()` to select
 * an adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export function withDispatchOnErrorFactory<TAdapters extends string = string>(
    eventBusResolver: DispatchOnErrorResolver<TAdapters>,
): WithDispatchOnError & WithDispatchOnErrorResolver<TAdapters> {
    const withDispatchOnErrorResolver: WithDispatchOnErrorResolver<TAdapters>["use"] =
        (adapterName) => {
            return (settings) => {
                const { token, payload } = settings;
                return withOnError((args, error) => {
                    const event = callInvocable(payload, { args, error });
                    if (event !== null) {
                        void eventBusResolver
                            .use(adapterName)
                            .dispatch(token, event);
                    }
                });
            };
        };

    const middleware = withDispatchOnErrorResolver() as WithDispatchOnError &
        WithDispatchOnErrorResolver<TAdapters>;
    middleware.use = withDispatchOnErrorResolver;
    return middleware;
}
