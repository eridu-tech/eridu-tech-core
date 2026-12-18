/**
 * @module EventBus
 */

import { ProxyEventDispatcher } from "@/event-bus/implementations/derivables/proxy-event-bus-resolver/proxy-event-dispatcher.js";

import type { Promisable } from "type-fest";

import type {
    BaseEventMap,
    EventBusSchemaSettings,
    EventListener,
    EventMapSchema,
    IEventBusResolver,
    IEventDispatcher,
    InferEvent,
} from "@/event-bus/contracts/_module-exports.js";
import type {
    InvocableFn,
    OneOrArray,
    ProxyResolverSettings,
} from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyEventBusResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type ProxyEventBusResolverSettings<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> = ProxyResolverSettings<IEventBusResolver<TAdapters, TEventMap>> & {
    onAfterInit: InvocableFn<
        [listener: InvocableFn<[], Promisable<void>>],
        void
    >;
};

/**
 * An {@link IEventBusResolver} that delegates to an event bus resolver
 * resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * Register listeners with `addListener()` during container initialization,
 * before the application starts.
 *
 * @template TAdapters - Union type of the registered adapter names.
 * @template TEventMap - Event map used by the event bus.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export class ProxyEventBusResolver<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> implements IEventBusResolver<TAdapters, TEventMap> {
    readonly #settings: ProxyEventBusResolverSettings<TAdapters, TEventMap>;

    constructor(settings: ProxyEventBusResolverSettings<TAdapters, TEventMap>) {
        this.#settings = settings;
    }

    async addListener<TEventName extends keyof TEventMap>(
        eventNames: OneOrArray<TEventName>,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        this.#settings.onAfterInit(async () => {
            await this.#settings.get().addListener(eventNames, listener);
        });
        return Promise.resolve();
    }

    use(adapterName?: TAdapters): IEventDispatcher<TEventMap> {
        return new ProxyEventDispatcher(this.#settings, adapterName);
    }

    withSchema<TNewEventMap extends BaseEventMap>(
        eventMapSchema: EventMapSchema<TNewEventMap>,
        settings?: EventBusSchemaSettings,
    ): IEventBusResolver<TAdapters, TNewEventMap> {
        return new ProxyEventBusResolver<TAdapters, TNewEventMap>({
            ...this.#settings,
            get: () =>
                this.#settings.get().withSchema(eventMapSchema, settings),
        });
    }
}
