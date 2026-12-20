/**
 * @module EventBus
 */

import { withBeforeHook } from "@/middleware/implementations/hooks/_module.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    BaseEvent,
    EventToken,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withDispatchBeforeFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type DispatchBeforeResolver<TAdapters extends string = string> = {
    /**
     * Selects the event bus used for dispatching.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     * @returns A dispatcher limited to `dispatch`.
     */
    use(adapterName?: TAdapters): Pick<IEventDispatcher, "dispatch">;
};

/**
 * Data passed to the {@link WithDispatchBeforeSettings.payload} invocable.
 *
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchBeforePayloadSettings<
    TParameters extends Array<unknown> = Array<unknown>,
> = {
    /**
     * Arguments passed to the wrapped function.
     */
    args: TParameters;
};

/**
 * Settings for a middleware created by {@link withDispatchBeforeFactory}.
 *
 * @typeParam TEvent - Event payload type.
 * @typeParam TParameters - Tuple type of the wrapped function's parameters.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchBeforeSettings<
    TEvent extends BaseEvent = BaseEvent,
    TParameters extends Array<unknown> = Array<unknown>,
> = {
    /**
     * Token of the event to dispatch before the wrapped function is invoked.
     */
    token: EventToken<TEvent>;

    /**
     * Produces the event payload from the wrapped function's arguments.
     * Receives {@link WithDispatchBeforePayloadSettings} with `args`. Return
     * `null` to skip dispatching.
     */
    payload: Invocable<
        [settings: WithDispatchBeforePayloadSettings<TParameters>],
        TEvent | null
    >;
};

/**
 * Middleware factory that dispatches an event before the wrapped function runs.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchBefore = <
    TEvent extends BaseEvent,
    TParameters extends Array<unknown>,
    TReturn,
>(
    settings: WithDispatchBeforeSettings<TEvent, TParameters>,
) => MiddlewareFn<TParameters, Promise<TReturn>>;

/**
 * Resolver-facing API returned by {@link withDispatchBeforeFactory}.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export type WithDispatchBeforeResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter used by the returned middleware factory.
     *
     * @param adapterName - Adapter alias; defaults to the resolver's default adapter.
     */
    use(adapterName?: TAdapters): WithDispatchBefore;
};

/**
 * Creates a middleware factory that dispatches an event before the wrapped
 * function runs.
 *
 * The payload is produced from the function's `args` and dispatched before the
 * function is invoked. Returning `null` skips dispatching.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 * @param eventBusResolver - Resolver used to select the event bus.
 * @returns A {@link WithDispatchBefore} that also exposes `use()` to select an
 * adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/middlewares"`
 * @group Middlewares
 */
export function withDispatchBeforeFactory<TAdapters extends string = string>(
    eventBusResolver: DispatchBeforeResolver<TAdapters>,
): WithDispatchBefore & WithDispatchBeforeResolver<TAdapters> {
    const withDispatchBeforeResolver: WithDispatchBeforeResolver<TAdapters>["use"] =
        (adapterName) => {
            return (settings) => {
                const { token, payload } = settings;
                return withBeforeHook((args) => {
                    const event = callInvocable(payload, { args });
                    if (event !== null) {
                        void eventBusResolver
                            .use(adapterName)
                            .dispatch(token, event);
                    }
                });
            };
        };

    const middleware = withDispatchBeforeResolver() as WithDispatchBefore &
        WithDispatchBeforeResolver<TAdapters>;
    middleware.use = withDispatchBeforeResolver;
    return middleware;
}
