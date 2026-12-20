/**
 * @module EventBus
 */

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    BaseEvent,
    EventListenerFn,
} from "@/event-bus/contracts/event-bus-adapter.contract.js";
import type {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    UnableToAddListenerEventBusError,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    UnableToDispatchEventBusError,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    UnableToRemoveListenerEventBusError,
} from "@/event-bus/contracts/event-bus.errors.js";
import type {
    IInvocableObject,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationError,
} from "@/utilities/_module-exports.js";

/**
 * A typed token that identifies an event by name and payload type.
 *
 * @typeParam TEvent - The type of the event payload.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type EventToken<TEvent extends BaseEvent = BaseEvent> = {
    /**
     * The event name string.
     */
    readonly eventName: string;

    /**
     * Optional schema used to validate event data for `eventName`.
     */
    readonly schema?: StandardSchemaV1<TEvent>;

    /**
     * Phantom type used only for inference; never set at runtime.
     */
    readonly _type?: TEvent;
};

/**
 * Options for creating an {@link EventToken}.
 *
 * @typeParam TEvent - The type of the event payload.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type EventTokenSettings<TEvent extends BaseEvent = BaseEvent> = {
    /**
     * Optional schema used to validate event data for the event.
     */
    schema?: StandardSchemaV1<TEvent>;
};

/**
 * Creates a typed event token for `eventName`.
 *
 * @typeParam TEvent - The type of the event payload.
 * @param eventName - The event name.
 * @param settings - Optional token settings.
 * @returns A new {@link EventToken} for `eventName`.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export function eventToken<TEvent extends BaseEvent>(
    eventName: string,
    settings: EventTokenSettings<TEvent> = {},
): EventToken<TEvent> {
    const { schema } = settings;
    return {
        eventName,
        schema,
    };
}

/**
 * Maps an event map to the tokens used to subscribe to each event.
 *
 * @typeParam TDeps - Record of event names to event payload types.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type ToEventTokenDeps<
    TDeps extends Record<string, BaseEvent> = Record<string, BaseEvent>,
> = {
    [K in keyof TDeps]: EventToken<TDeps[K]>;
};

/**
 * A map of event names to their event payloads.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type Events = Record<string, BaseEvent>;

/**
 * Union of event payloads from `TEvents`, each tagged with its event name as
 * `type`.
 *
 * @typeParam TEvents - Event map to infer from.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type InferEvents<TEvents extends Events = Events> = {
    [K in keyof TEvents]: TEvents[K] & {
        type: K;
    };
}[keyof TEvents];

/**
 * Object-form event listener with an `invoke` method.
 *
 * @typeParam TEvent - The type of the event payload.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventListenerObject<TEvent> = IInvocableObject<[event: TEvent]>;

/**
 * Event listener: either a function or an object with an `invoke` method.
 *
 * @typeParam TEvent - The type of the event payload.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type EventListener<TEvent> =
    IEventListenerObject<TEvent> | EventListenerFn<TEvent>;

/**
 * Removes a subscription and cleans up its listener.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type Unsubscribe = () => Promise<void>;

/**
 * Token-based event bus contract for subscribing to and unsubscribing from
 * events, independent of the underlying adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventListenable = {
    /**
     * Subscribes `listener` to one or more events.
     *
     * Duplicate registrations of the same listener for an event are ignored.
     *
     * @typeParam TEvents - Event map whose values are the event payloads.
     * @param events - Event name to token map to subscribe to.
     * @param listener - Listener invoked with the union of the subscribed
     * events, each tagged with its event name as `type`.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     */
    addListener<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void>;

    /**
     * Subscribes `listener` to a single event.
     *
     * Duplicate registrations of the same listener for the event are ignored.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param events - The event token to subscribe to.
     * @param listener - Listener invoked with the event payload.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     */
    addListener<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void>;

    /**
     * Unsubscribes `listener` from one or more events.
     *
     * Removing a listener that was not registered is a no-op.
     *
     * @typeParam TEvents - Event map whose values are the event payloads.
     * @param events - Event name to token map to unsubscribe from.
     * @param listener - Listener to remove.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToRemoveListenerEventBusError} When the adapter fails
     * while removing the listener.
     */
    removeListener<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void>;

    /**
     * Unsubscribes `listener` from a single event.
     *
     * Removing a listener that was not registered is a no-op.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param events - The event token to unsubscribe from.
     * @param listener - Listener to remove.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToRemoveListenerEventBusError} When the adapter fails
     * while removing the listener.
     */
    removeListener<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void>;

    /**
     * Subscribes `listener` to `event` and automatically unsubscribes it after
     * the first occurrence.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param event - The event token to subscribe to.
     * @param listener - Listener invoked with the event payload.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     */
    listenOnce<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void>;

    /**
     * Returns a Promise that resolves with the next event dispatched for
     * `event`.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param event - The event token to wait for.
     * @returns A Promise resolving to the next event payload.
     * @throws {ValidationError} When event validation fails.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     */
    asPromise<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
    ): Promise<TEvent>;

    /**
     * Subscribes `listener` to `event` once and returns an unsubscribe
     * function.
     *
     * The listener is automatically removed after the first occurrence.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param event - The event token to subscribe to.
     * @param listener - Listener invoked with the event payload.
     * @returns A cleanup function that removes the listener.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     */
    subscribeOnce<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<Unsubscribe>;

    /**
     * Subscribes `listener` to one or more events and returns an unsubscribe
     * function.
     *
     * The same listener is only added once per event.
     *
     * @typeParam TEvents - Event map whose values are the event payloads.
     * @param events - Event name to token map to subscribe to.
     * @param listener - Listener invoked with the union of the subscribed
     * events, each tagged with its event name as `type`.
     * @returns A cleanup function that removes the listener from the subscribed
     * events.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     * @throws {UnableToRemoveListenerEventBusError} When the adapter fails
     * while removing a listener through the returned cleanup function.
     */
    subscribe<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<Unsubscribe>;

    /**
     * Subscribes `listener` to a single event and returns an unsubscribe
     * function.
     *
     * The same listener is only added once for the event.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param events - The event token to subscribe to.
     * @param listener - Listener invoked with the event payload.
     * @returns A cleanup function that removes the listener.
     * @throws {ValidationError} Inside the listener.
     * @throws {UnableToAddListenerEventBusError} When the adapter fails while
     * adding the listener.
     * @throws {UnableToRemoveListenerEventBusError} When the adapter fails
     * while removing the listener through the returned cleanup function.
     */
    subscribe<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<Unsubscribe>;
};

/**
 * Token-based event bus contract for dispatching events, independent of the
 * underlying adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventDispatcher = {
    /**
     * Dispatches `event` for `token`.
     *
     * @typeParam TEvent - The type of the event payload.
     * @param token - The event token to dispatch.
     * @param event - The event payload to dispatch.
     * @throws {ValidationError} When event validation fails.
     * @throws {UnableToDispatchEventBusError} When the adapter fails while
     * dispatching the event.
     */
    dispatch<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        event: TEvent,
    ): Promise<void>;
};

/**
 * Token-based event bus contract combining listening and dispatching.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventBus = IEventListenable & IEventDispatcher;
