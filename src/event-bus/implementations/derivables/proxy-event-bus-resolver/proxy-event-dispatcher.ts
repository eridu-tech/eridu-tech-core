/**
 * @module EventBus
 */

import type {
    BaseEventMap,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";
import type { ProxyEventBusResolverSettings } from "@/event-bus/implementations/derivables/proxy-event-bus-resolver/proxy-event-bus-resolver.js";

/**
 * @internal
 */
export class ProxyEventDispatcher<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> implements IEventDispatcher<TEventMap> {
    readonly #settings: ProxyEventBusResolverSettings<TAdapters, TEventMap>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxyEventBusResolverSettings<TAdapters, TEventMap>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    async dispatch<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        event: TEventMap[TEventName],
    ): Promise<void> {
        const eventBusResolver = this.#settings.get();
        await eventBusResolver
            .use(this.#adapterName)
            .dispatch(eventName, event);
    }
}
