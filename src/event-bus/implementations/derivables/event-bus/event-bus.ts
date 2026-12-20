/**
 * @module EventBus
 */

import { handleUnexpectedEventBusAdapterError } from "@/event-bus/implementations/derivables/event-bus/handle-unexpected-event-bus-adapter-error.js";
import { isEventToken } from "@/event-bus/implementations/derivables/event-bus/is-event-token.js";
import { ListenerStore } from "@/event-bus/implementations/derivables/event-bus/listener-store.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { resolveInvocable, validate } from "@/utilities/_module-exports.js";

import type {
    BaseEvent,
    EventListener,
    EventListenerFn,
    Events,
    EventToken,
    IEventBus,
    IEventBusAdapter,
    InferEvents,
    ToEventTokenDeps,
    Unsubscribe,
} from "@/event-bus/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

/**
 * Configuration for the `EventBus` class.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusSettings = {
    /**
     * The underlying event-bus adapter that handles message dispatching and subscription.
     */
    adapter: IEventBusAdapter;

    /**
     * This setting is only used for testing; do not use it in your code.
     *
     * @internal
     */
    _onUncaughtRejection?: (error: unknown) => void;
};

/**
 * `EventBus` class can be derived from any {@link IEventBusAdapter | `IEventBusAdapter`}.
 *
 * Unexpected errors thrown by the adapter are converted into the matching `UnableTo*EventBusError`
 * with the original error preserved as `cause`, so `IEventBus` methods only reject with event bus errors.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export class EventBus implements IEventBus {
    readonly #store = new ListenerStore();
    readonly #adapter: IEventBusAdapter;

    /**
     * This instance variable is only used for testing.
     */
    readonly #onUncaughtRejection: InvocableFn<[error: unknown], void>;

    constructor(settings: EventBusSettings) {
        const {
            _onUncaughtRejection = (error) => {
                console.error(
                    `An error of type "${String(error)}" occurred in event listener`,
                );
            },
            adapter,
        } = settings;

        this.#adapter = withPlugin(
            {
                dispatch: (eventName, eventData) =>
                    adapter.dispatch(eventName, eventData),
                addListener: (eventName, listener) =>
                    adapter.addListener(eventName, listener),
                removeListener: (eventName, listener) =>
                    adapter.removeListener(eventName, listener),
            } satisfies IEventBusAdapter,
            handleUnexpectedEventBusAdapterError(),
        );
        this.#onUncaughtRejection = _onUncaughtRejection;
    }

    async #validateEvent<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        event: BaseEvent,
    ): Promise<TEvent> {
        if (token.schema === undefined) {
            return event as TEvent;
        }
        return validate(token.schema, event as TEvent);
    }

    #createListenerWrapper<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        listener: EventListener<any>,
        eventType?: string,
    ): EventListenerFn<BaseEvent> {
        return async (event: BaseEvent) => {
            try {
                const validatedEvent = await this.#validateEvent(token, event);
                let payload = validatedEvent;
                if (eventType !== undefined) {
                    payload = {
                        ...validatedEvent,
                        type: eventType,
                    };
                }
                await resolveInvocable(listener)(payload);
            } catch (error: unknown) {
                this.#onUncaughtRejection(error);
            }
        };
    }

    async #addListenerToToken<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        listener: EventListener<any>,
        eventType?: string,
    ): Promise<void> {
        const { eventName } = token;
        const resolvedListener = this.#store.getOrAdd<BaseEvent>(
            eventName,
            listener as EventListener<BaseEvent>,
            this.#createListenerWrapper(token, listener, eventType),
        );
        try {
            await this.#adapter.addListener(eventName, resolvedListener);
        } catch (error: unknown) {
            this.#store.getAndRemove(eventName, listener);
            throw error;
        }
    }

    async #addListenerMany<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void> {
        const entries = Object.entries(events as Record<string, EventToken>);
        for (const [eventType, token] of entries) {
            await this.#addListenerToToken(token, listener, eventType);
        }
    }

    async addListener<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void>;
    async addListener<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void>;
    async addListener(
        events: EventToken | ToEventTokenDeps<Events>,
        listener: EventListener<any>,
    ): Promise<void> {
        if (isEventToken(events)) {
            await this.#addListenerToToken(events, listener);
            return;
        }
        await this.#addListenerMany(events, listener);
    }

    async #removeListenerFromToken<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        listener: EventListener<any>,
    ): Promise<void> {
        const { eventName } = token;
        const resolvedListener = this.#store.getAndRemove(
            eventName,
            listener as EventListener<BaseEvent>,
        );
        if (resolvedListener === null) {
            return;
        }
        try {
            await this.#adapter.removeListener(eventName, resolvedListener);
        } catch (error: unknown) {
            this.#store.getOrAdd(eventName, listener, resolvedListener);
            throw error;
        }
    }

    async #removeListenerMany<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void> {
        for (const token of Object.values(
            events as Record<string, EventToken>,
        )) {
            await this.#removeListenerFromToken(token, listener);
        }
    }

    async removeListener<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<void>;
    async removeListener<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void>;
    async removeListener(
        events: EventToken | ToEventTokenDeps<Events>,
        listener: EventListener<any>,
    ): Promise<void> {
        if (isEventToken(events)) {
            await this.#removeListenerFromToken(events, listener);
            return;
        }
        await this.#removeListenerMany(events, listener);
    }

    async listenOnce<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<void> {
        const eventName = event.eventName;
        const wrappedListener: EventListenerFn<BaseEvent> = async (
            eventData,
        ) => {
            try {
                const validatedEvent = await this.#validateEvent(
                    event,
                    eventData,
                );
                await resolveInvocable(listener)(validatedEvent);
            } catch (error: unknown) {
                this.#onUncaughtRejection(error);
            } finally {
                await this.removeListener(event, listener);
            }
        };

        const resolvedListener = this.#store.getOrAdd<BaseEvent>(
            eventName,
            listener as EventListener<BaseEvent>,
            wrappedListener,
        );
        try {
            await this.#adapter.addListener(eventName, resolvedListener);
        } catch (error: unknown) {
            this.#store.getAndRemove(eventName, listener);
            throw error;
        }
    }

    asPromise<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
    ): Promise<TEvent> {
        return new Promise((resolve, reject) => {
            this.listenOnce(event, resolve)
                .then(() => {})
                .catch(reject);
        });
    }

    async subscribeOnce<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<Unsubscribe> {
        await this.listenOnce(event, listener);
        return async () => {
            await this.removeListener(event, listener);
        };
    }

    async #subscribeOne<TEvent extends BaseEvent>(
        event: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<Unsubscribe> {
        await this.#addListenerToToken(event, listener);
        return async () => {
            await this.#removeListenerFromToken(event, listener);
        };
    }

    async #subscribeMany<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<Unsubscribe> {
        const entries = Object.entries(events as Record<string, EventToken>);
        for (const [eventType, token] of entries) {
            await this.#addListenerToToken(token, listener, eventType);
        }
        return async () => {
            for (const [, token] of entries) {
                await this.#removeListenerFromToken(token, listener);
            }
        };
    }

    async subscribe<TEvents extends Events>(
        events: ToEventTokenDeps<TEvents>,
        listener: EventListener<InferEvents<TEvents>>,
    ): Promise<Unsubscribe>;
    async subscribe<TEvent extends BaseEvent>(
        events: EventToken<TEvent>,
        listener: EventListener<TEvent>,
    ): Promise<Unsubscribe>;
    async subscribe(
        events: EventToken | ToEventTokenDeps<Events>,
        listener: EventListener<any>,
    ): Promise<Unsubscribe> {
        if (isEventToken(events)) {
            return this.#subscribeOne(events, listener);
        }
        return this.#subscribeMany(events, listener);
    }

    async dispatch<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        event: TEvent,
    ): Promise<void> {
        const { eventName } = token;
        const validatedEvent = await this.#validateEvent(token, event);
        await this.#adapter.dispatch(eventName, validatedEvent);
    }
}
