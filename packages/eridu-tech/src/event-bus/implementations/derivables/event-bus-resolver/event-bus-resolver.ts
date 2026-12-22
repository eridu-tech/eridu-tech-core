/**
 * @module EventBus
 */

import { EventBus } from "@/event-bus/implementations/derivables/event-bus/_module.js";
import { isEventToken } from "@/event-bus/implementations/derivables/event-bus/is-event-token.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type {
    BaseEvent,
    EventListener,
    Events,
    EventToken,
    IEventBusAdapter,
    IEventBusResolver,
    IEventDispatcher,
    InferEvents,
    ToEventTokenDeps,
} from "@/event-bus/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, IEventBusAdapter>
>;

/**
 * Configuration for `EventBusResolver`. Provide named adapters and optionally
 * select the default adapter.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusResolverSettings<TAdapters extends string = string> = {
    /**
     * Named registry of event-bus adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
     */
    adapters: EventBusAdapters<TAdapters>;

    /**
     * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * Creates an event bus for each registered adapter.
 * Call `init()` before registering listeners or selecting an event bus.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export class EventBusResolver<TAdapters extends string = string>
    implements IEventBusResolver<TAdapters>, IInitizable
{
    readonly #settings: EventBusResolverSettings<TAdapters>;

    constructor(settings: EventBusResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, EventBus>>;

    init(): void {
        const { adapters } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            this.#factories[adapterName] = new EventBus({
                adapter,
            });
        }
    }

    /**
     * Registers the listener on every configured adapter.
     * Call this during setup, before the application starts.
     */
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
        listener: EventListener<never>,
    ): Promise<void> {
        const resolvedListener = listener as unknown as EventListener<BaseEvent>;
        for (const adapterName in this.#factories) {
            const eventBus = this.#factories[adapterName];
            if (eventBus === undefined) {
                continue;
            }
            if (isEventToken(events)) {
                await eventBus.addListener(events, resolvedListener);
            } else {
                await eventBus.addListener(events, resolvedListener);
            }
        }
    }

    use(adapterName: TAdapters | undefined = this.#settings.defaultAdapter): IEventDispatcher {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                EventBus.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const eventBus = this.#factories[adapterName];
        if (eventBus === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return eventBus;
    }
}
