/**
 * @module EventBus
 */

import { EventBusResolver } from "@/event-bus/implementations/derivables/event-bus-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type {
    BaseEventMap,
    IEventBusAdapter,
} from "@/event-bus/contracts/_module-exports.js";
import type { EventBusResolverSettings } from "@/event-bus/implementations/derivables/event-bus-resolver/_module.js";

/**
 * Named registry of event-bus adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<IEventBusAdapter>>
>;

/**
 * Settings for {@link eventBusResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TEventMap - Event map used by the event bus.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusResolverProviderSettings<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> = EnhancerSetting<EventBusResolver<TAdapters, TEventMap>> &
    Omit<EventBusResolverSettings<TAdapters, TEventMap>, "adapters"> & {
        /**
         * Named registry of event-bus adapter tokens.
         */
        adapters: EventBusAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link eventBusResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TEventMap - Event map used by the event bus.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export type EventBusResolverExports<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> = {
    eventBusResolver: EventBusResolver<TAdapters, TEventMap>;
};

/**
 * Creates a provider factory that registers an {@link EventBusResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TEventMap - Event map used by the event bus.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `eventBusResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus"`
 * @group Derivables
 */
export function eventBusResolverProvider<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
>(
    settings: EventBusResolverProviderSettings<TAdapters, TEventMap>,
): ProviderFactory<EventBusResolverExports<TAdapters, TEventMap>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            eventBusResolver: container.registerFactory({
                label: EventBusResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new EventBusResolver<TAdapters, TEventMap>({
                        ...rest,
                        adapters: deps,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
