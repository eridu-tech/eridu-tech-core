/**
 * @module EventBus
 */

import { handleUnexpectedEventBusAdapterError } from "@/event-bus/implementations/derivables/event-bus/handle-unexpected-event-bus-adapter-error.js";
import { ListenerStore } from "@/event-bus/implementations/derivables/event-bus/listener-store.js";
import { withEventBusSchema } from "@/event-bus/implementations/derivables/event-bus/with-event-bus-schema.js";
import { withListenerTracking } from "@/event-bus/implementations/plugins/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import {
    resolveInvocable,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type {
    IEventBus,
    IEventBusAdapter,
    IEventBusBase,
    EventBusSchemaSettings,
    EventMapSchema,
    BaseEvent,
    BaseEventMap,
    EventListener,
    EventListenerFn,
    Unsubscribe,
    InferEvent,
} from "@/event-bus/contracts/_module-exports.js";
import type { OneOrArray, InvocableFn } from "@/utilities/_module-exports.js";

/**
 * A helper function to create a typed {@link EventMapSchema}.
 * This provides type-safety when defining the schema map for your events.
 *
 * @param eventMapSchema - The event map schema to define.
 * @returns The same event map schema with proper type inference.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export function defineEventMapSchema<TEventMap extends BaseEventMap>(
    eventMapSchema: EventMapSchema<TEventMap>,
): EventMapSchema<TEventMap> {
    return eventMapSchema;
}

/**
 * Configuration for the `EventBus` class.
 * Extends {@link EventBusSettingsBase | `EventBusSettingsBase`} with a required adapter.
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
     * Thist settings is only used for testing, dont use it in your code !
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
export class EventBus<
    TEventMap extends BaseEventMap = BaseEventMap,
> implements IEventBus<TEventMap> {
    readonly #store = new ListenerStore();
    readonly #adapter: IEventBusAdapter;

    /**
     * Thist instance variable is only used for testing!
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

    withSchema<TEventMap_ extends BaseEventMap>(
        eventMapSchema: EventMapSchema<TEventMap_>,
        settings: EventBusSchemaSettings = {},
    ): IEventBusBase<TEventMap_> {
        const { shouldValidateListeners = true } = settings;

        const plugin = withEventBusSchema({
            eventMapSchema,
            shouldValidateListeners,
        });
        const newAdapter = withPlugin(this.#adapter, [
            shouldValidateListeners ? withListenerTracking(plugin) : plugin,
        ]);

        return new EventBus<TEventMap_>({
            adapter: newAdapter,
            _onUncaughtRejection: this.#onUncaughtRejection,
        });
    }

    #createWrappedListener<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ) {
        return async (event: InferEvent<TEventMap, TEventName>) => {
            try {
                await resolveInvocable(listener)({
                    ...event,
                    type: eventName,
                });
            } catch (error: unknown) {
                this.#onUncaughtRejection(error);
            }
        };
    }

    async #addListener<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        if (typeof eventName !== "string") {
            throw new TypeError(
                "Event name must be a string to add a listener.",
            );
        }
        const resolvedListener = this.#store.getOrAdd(
            eventName,
            listener,
            this.#createWrappedListener(eventName, listener),
        );
        try {
            await this.#adapter.addListener(
                eventName,
                resolvedListener as EventListenerFn<BaseEvent>,
            );
        } catch (error: unknown) {
            this.#store.getAndRemove(eventName, listener);
            throw error;
        }
    }

    async addListener<TEventName extends keyof TEventMap>(
        eventNames: OneOrArray<TEventName>,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        for (const eventName of resolveOneOrMore<TEventName>(eventNames)) {
            await this.#addListener(eventName, listener);
        }
    }

    async #removeListener<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        if (typeof eventName !== "string") {
            throw new TypeError(
                "Event name must be a string to remove a listener.",
            );
        }
        const resolvedListener = this.#store.getAndRemove(eventName, listener);
        if (resolvedListener === null) {
            return;
        }
        try {
            await this.#adapter.removeListener(
                eventName,
                resolvedListener as EventListenerFn<BaseEvent>,
            );
        } catch (error: unknown) {
            this.#store.getOrAdd(eventName, listener, resolvedListener);
            throw error;
        }
    }

    async removeListener<TEventName extends keyof TEventMap>(
        eventNames: OneOrArray<TEventName>,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        for (const eventName of resolveOneOrMore<TEventName>(eventNames)) {
            await this.#removeListener(eventName, listener);
        }
    }

    async listenOnce<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        if (typeof eventName !== "string") {
            throw new TypeError(
                "Event name must be a string to listen for a single event.",
            );
        }
        const wrappedListener = async (
            event_: InferEvent<TEventMap, TEventName>,
        ) => {
            try {
                const resolvedListener = resolveInvocable(listener);
                await resolvedListener(event_);
            } catch (error: unknown) {
                this.#onUncaughtRejection(error);
            } finally {
                await this.removeListener(eventName, listener);
            }
        };

        const resolvedListener = this.#store.getOrAdd(
            eventName,
            listener,
            wrappedListener,
        );
        try {
            await this.#adapter.addListener(
                eventName,
                resolvedListener as EventListenerFn<BaseEvent>,
            );
        } catch (error: unknown) {
            this.#store.getAndRemove(eventName, listener);
            throw error;
        }
    }

    asPromise<TEventName extends keyof TEventMap>(
        eventName: TEventName,
    ): Promise<InferEvent<TEventMap, TEventName>> {
        return new Promise((resolve, reject) => {
            this.listenOnce(eventName, resolve)
                .then(() => {})
                .catch(reject);
        });
    }

    async subscribeOnce<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<Unsubscribe> {
        await this.listenOnce(eventName, listener);
        const unsubscribe = async () => {
            await this.removeListener(eventName, listener);
        };
        return unsubscribe;
    }

    async #subscribe<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<Unsubscribe> {
        await this.addListener(eventName, listener);
        const unsubscribe = async () => {
            await this.removeListener(eventName, listener);
        };
        return unsubscribe;
    }

    async subscribe<TEventName extends keyof TEventMap>(
        eventNames: OneOrArray<TEventName>,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<Unsubscribe> {
        const unsubscribeArr: Array<Unsubscribe> = [];
        for (const eventName of resolveOneOrMore<TEventName>(eventNames)) {
            const unsubscribe = await this.#subscribe(eventName, listener);
            unsubscribeArr.push(unsubscribe);
        }
        return async () => {
            for (const unsubscribe of unsubscribeArr) {
                await unsubscribe();
            }
        };
    }

    async dispatch<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        event: TEventMap[TEventName],
    ): Promise<void> {
        if (typeof eventName !== "string") {
            throw new TypeError(
                "Event name must be a string to dispatch an event.",
            );
        }
        await this.#adapter.dispatch(eventName, event);
    }
}
