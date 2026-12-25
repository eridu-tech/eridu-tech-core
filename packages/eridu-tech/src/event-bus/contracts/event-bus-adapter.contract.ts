import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * The base shape of an event payload. An event is a plain record of properties.
 */
export type BaseEvent = Record<string, unknown>;

/**
 * Function form of an event listener. It is invoked with the event payload.
 *
 * @typeParam TEvent - The type of the event payload.
 */
export type EventListenerFn<TEvent> = InvocableFn<[event: TEvent]>;

/**
 * Adapter contract for dispatching events.
 */
export type IEventBusDispatcherAdapter = {
    /**
     * The `dispatch` method is used for dispatching one or multiple `events`.
     */
    dispatch(eventName: string, eventData: BaseEvent): Promise<void>;
};

/**
 * Adapter contract for adding and removing event listeners.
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
