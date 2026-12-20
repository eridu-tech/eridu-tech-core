/**
 * @module EventBus
 */

import { withAfterHook } from "@/middleware/implementations/hooks/_module.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    BaseEvent,
    EventToken,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withDispatchAfterFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type DispatchAfterResolver<TAdapters extends string = string> = {
    /**
     * Selects the event bus used for dispatching.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     * @returns A dispatcher limited to `dispatch`.
     */
    use(adapterName?: TAdapters): Pick<IEventDispatcher, "dispatch">;
};

/**
 * Data passed to the {@link WithDispatchAfterSettings.payload} invocable.
 *
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 * @typeParam TReturn - Return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchAfterPayloadSettings<
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = {
    /**
     * Arguments passed to the wrapped function.
     */
    args: TParameters;

    /**
     * Value returned by the wrapped function.
     */
    returnValue: TReturn;
};

/**
 * Settings for a middleware created by {@link withDispatchAfterFactory}.
 *
 * @typeParam TEvent - Event payload type.
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 * @typeParam TReturn - Return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchAfterSettings<
    TEvent extends BaseEvent = BaseEvent,
    TParameters extends Array<unknown> = Array<unknown>,
    TReturn = unknown,
> = {
    /**
     * Token of the event to dispatch after the wrapped function resolves.
     */
    token: EventToken<TEvent>;

    /**
     * Produces the event payload from the wrapped function's result.
     * Receives {@link WithDispatchAfterPayloadSettings} with `args` and
     * `returnValue`. Return `null` to skip dispatching.
     */
    payload: Invocable<
        [settings: WithDispatchAfterPayloadSettings<TParameters, TReturn>],
        TEvent | null
    >;
};

/**
 * Middleware factory that dispatches an event after the wrapped function
 * resolves.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchAfter = <
    TEvent extends BaseEvent,
    TParameters extends Array<unknown>,
    TReturn,
>(
    settings: WithDispatchAfterSettings<TEvent, TParameters, TReturn>,
) => MiddlewareFn<TParameters, Promise<TReturn>>;

/**
 * Resolver-facing API returned by {@link withDispatchAfterFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchAfterResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter used by the returned middleware factory.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     */
    use(adapterName?: TAdapters): WithDispatchAfter;
};

/**
 * Creates a middleware factory that dispatches an event after the wrapped
 * function resolves.
 *
 * The payload is produced from the function's `args` and `returnValue` and
 * dispatched after it completes. Returning `null` skips dispatching.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 * @param eventBusResolver - Resolver used to select the event bus.
 * @returns A {@link WithDispatchAfter} that also exposes `use()` to select an
 * adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export function withDispatchAfterFactory<TAdapters extends string = string>(
    eventBusResolver: DispatchAfterResolver<TAdapters>,
): WithDispatchAfter & WithDispatchAfterResolver<TAdapters> {
    const withDispatchAfterResolver: WithDispatchAfterResolver<TAdapters>["use"] =
        (adapterName) => {
            return (settings) => {
                const { token, payload } = settings;
                return withAfterHook((args, returnValue) => {
                    const event = callInvocable(payload, { args, returnValue });
                    if (event !== null) {
                        void eventBusResolver
                            .use(adapterName)
                            .dispatch(token, event);
                    }
                });
            };
        };

    const middleware = withDispatchAfterResolver() as WithDispatchAfter &
        WithDispatchAfterResolver<TAdapters>;
    middleware.use = withDispatchAfterResolver;
    return middleware;
}
