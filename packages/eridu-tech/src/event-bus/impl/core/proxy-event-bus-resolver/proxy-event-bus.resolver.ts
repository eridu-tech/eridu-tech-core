import { isEventToken } from "@/event-bus/impl/core/event-bus/is-event-token.js";
import { ProxyEventDispatcher } from "@/event-bus/impl/core/proxy-event-bus-resolver/proxy-event-dispatcher.js";

import type {
    BaseEvent,
    EventListener,
    Events,
    EventToken,
    IEventBusResolver,
    IEventDispatcher,
    InferEvents,
    ToEventTokenDeps,
} from "@/event-bus/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";
import type { Promisable } from "type-fest";

/**
 * Settings used to construct a {@link ProxyEventBusResolver}.
 */
export type ProxyEventBusResolverSettings<TAdapters extends string = string> =
    ProxyResolverSettings<IEventBusResolver<TAdapters>> & {
        /**
         * Registers a listener that runs after the container is initialized.
         *
         * {@link ProxyEventBusResolver.addListener} uses it to defer listener
         * registration until the resolver is available.
         */
        onAfterInit: InvocableFn<[listener: InvocableFn<[], Promisable<void>>], void>;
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
 * @typeParam TAdapters - Union type of the registered adapter names.
 */
export class ProxyEventBusResolver<
    TAdapters extends string = string,
> implements IEventBusResolver<TAdapters> {
    readonly #settings: ProxyEventBusResolverSettings<TAdapters>;

    constructor(settings: ProxyEventBusResolverSettings<TAdapters>) {
        this.#settings = settings;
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
        listener: EventListener<never>,
    ): Promise<void> {
        const resolvedListener = listener as unknown as EventListener<BaseEvent>;
        this.#settings.onAfterInit(async () => {
            const eventBusResolver = this.#settings.get();
            if (isEventToken(events)) {
                await eventBusResolver.addListener(events, resolvedListener);
            } else {
                await eventBusResolver.addListener(events, resolvedListener);
            }
        });
        return Promise.resolve();
    }

    use(adapterName?: TAdapters): IEventDispatcher {
        return new ProxyEventDispatcher(this.#settings, adapterName);
    }
}
