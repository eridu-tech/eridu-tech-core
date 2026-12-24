import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 *
 *
 */
export type BaseEvent = Record<string, unknown>;

/**
 *
 *
 */
export type EventListenerFn<TEvent> = InvocableFn<[event: TEvent]>;

/**
 *
 *
 */
export type IEventBusDispatcherAdapter = {
    /**
     * The `dispatch` method is used for dispatching one or multiple `events`.
     */
    dispatch(eventName: string, eventData: BaseEvent): Promise<void>;
};

/**
 *
 *
 */
export type IEventBusListenableAdapter = {
    /**
     * The `addListener` method is used for adding {@link EventListenerFn | `EventListenerFn`} for certain `eventName`.
     */
    addListener(eventName: string, listener: EventListenerFn<BaseEvent>): Promise<void>;

    /**
     * The `removeListener` method is used for removing {@link EventListenerFn | `EventListenerFn`} for certain `eventName`.
     */
    removeListener(eventName: string, listener: EventListenerFn<BaseEvent>): Promise<void>;
};

/**
 * The `IEventBusAdapter` contract defines a way for dispatching and listening to events independent of underlying technology.
 * This contract is not meant to be used directly, instead you should use `IEventBus`
 */
export type IEventBusAdapter = IEventBusDispatcherAdapter & IEventBusListenableAdapter;
