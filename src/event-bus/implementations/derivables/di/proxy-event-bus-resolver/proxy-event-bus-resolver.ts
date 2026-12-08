/**
 * @module EventBus
 */

import { ProxyEventDispatcher } from "@/event-bus/implementations/derivables/di/proxy-event-bus-resolver/proxy-event-dispatcher.js";

import type { DiToken, IContainer } from "@/di/contracts/_module-exports.js";
import type {
    BaseEventMap,
    EventListener,
    IEventBusResolver,
    IEventDispatcher,
    InferEvent,
} from "@/event-bus/contracts/_module-exports.js";
import type { OneOrArray } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyEventBusResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/di"`
 * @group Derivables
 */
export type EventBusResolverSettings<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> = {
    /** Container used to resolve the registered event-bus resolver. */
    container: Pick<IContainer, "resolveOrFail" | "onAfterInit">;

    /** Token used to resolve the `IEventBusResolver` from the container. */
    resolverToken: DiToken<IEventBusResolver<TAdapters, TEventMap>>;
};

/**
 * An {@link IEventBusResolver} that delegates to an event bus resolver
 * registered in a DI container.
 *
 * The container resolves the resolver token on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation, so listeners are not shared.
 *
 * Register listeners with `addListener()` during container initialization,
 * before the application starts.
 *
 * @template TAdapters - Union type of the registered adapter names.
 * @template TEventMap - Event map used by the event bus.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/di"`
 * @group Derivables
 */
export class ProxyEventBusResolver<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> implements IEventBusResolver<TAdapters, TEventMap> {
    readonly #container: Pick<IContainer, "resolveOrFail" | "onAfterInit">;
    readonly #resolverToken: DiToken<IEventBusResolver<TAdapters, TEventMap>>;

    constructor(settings: EventBusResolverSettings<TAdapters, TEventMap>) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    async addListener<TEventName extends keyof TEventMap>(
        eventNames: OneOrArray<TEventName>,
        listener: EventListener<InferEvent<TEventMap, TEventName>>,
    ): Promise<void> {
        this.#container.onAfterInit(
            { resolver: this.#resolverToken },
            async (deps) => {
                await deps.resolver.addListener(eventNames, listener);
            },
        );
        return Promise.resolve();
    }

    use(adapterName?: TAdapters): IEventDispatcher<TEventMap> {
        return new ProxyEventDispatcher(
            this.#container,
            this.#resolverToken,
            adapterName,
        );
    }
}
