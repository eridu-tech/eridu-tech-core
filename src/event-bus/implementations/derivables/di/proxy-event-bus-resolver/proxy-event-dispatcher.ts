/**
 * @module EventBus
 */

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    BaseEventMap,
    IEventBusResolver,
    IEventDispatcher,
} from "@/event-bus/contracts/_module-exports.js";

/**
 * @internal
 */
export class ProxyEventDispatcher<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> implements IEventDispatcher<TEventMap> {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IEventBusResolver<TAdapters, TEventMap>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<IEventBusResolver<TAdapters, TEventMap>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    async dispatch<TEventName extends keyof TEventMap>(
        eventName: TEventName,
        event: TEventMap[TEventName],
    ): Promise<void> {
        const eventBusResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        await eventBusResolver
            .use(this.#adapterName)
            .dispatch(eventName, event);
    }
}
