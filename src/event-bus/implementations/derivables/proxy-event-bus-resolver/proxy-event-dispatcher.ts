/**
 * @module EventBus
 */

import type {
    BaseEvent,
    EventToken,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";
import type { ProxyEventBusResolverSettings } from "@/event-bus/implementations/derivables/proxy-event-bus-resolver/proxy-event-bus-resolver.js";

/**
 * @internal
 */
export class ProxyEventDispatcher<
    TAdapters extends string = string,
> implements IEventDispatcher {
    readonly #settings: ProxyEventBusResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxyEventBusResolverSettings<TAdapters>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    async dispatch<TEvent extends BaseEvent>(
        token: EventToken<TEvent>,
        event: TEvent,
    ): Promise<void> {
        const eventBusResolver = this.#settings.get();
        await eventBusResolver.use(this.#adapterName).dispatch(token, event);
    }
}
