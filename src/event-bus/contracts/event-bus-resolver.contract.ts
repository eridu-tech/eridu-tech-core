/**
 * @module EventBus
 */

import type {
    BaseEventMap,
    EventBusSchemaSettings,
    EventMapSchema,
    IEventDispatcher,
    IEventListenable,
} from "@/event-bus/contracts/event-bus.contract.js";

/**
 * Adds schema validation support to an event bus resolver.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventBusResolverSchema<TAdapters extends string = string> = {
    /**
     * Returns a typed event bus resolver whose resolved event buses validate
     * event data with Standard Schema validators.
     *
     * @typeParam TEventMap - The event map inferred from the schemas.
     * @param eventMapSchema - A map of event names to Standard Schema validators.
     * @param settings - Controls listener validation.
     * @returns An event bus resolver whose events are typed as `TEventMap`.
     */
    withSchema<TEventMap extends BaseEventMap>(
        eventMapSchema: EventMapSchema<TEventMap>,
        settings?: EventBusSchemaSettings,
    ): IEventBusResolver<TAdapters, TEventMap>;
};

/**
 * Event bus resolver contract for dynamically selecting and switching between event bus implementations.
 * Simplifies event bus adapter management by providing a single interface to access registered implementations.
 *
 * Typical usage:
 * - Development: Use in-memory event bus
 * - Testing: Use mock or no-op event bus
 * - Production: Use Redis Pub/Sub or message broker
 * All without changing application code (just switch the configured adapter).
 *
 * Event bus patterns:
 * - Local events: In-memory event bus for same-process event distribution
 * - Distributed events: Redis Pub/Sub or message queues for cross-service communication
 *
 * @template TAdapters - Union type of registered adapter names (e.g., "memory" | "redis" | "kafka")
 * @template TEventMap - Strongly-typed map of event names to event payloads
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/contracts"`
 * @group Contracts
 */
export type IEventBusResolver<
    TAdapters extends string = string,
    TEventMap extends BaseEventMap = BaseEventMap,
> = Pick<IEventListenable<TEventMap>, "addListener"> &
    IEventBusResolverSchema<TAdapters> & {
        /**
         * Retrieves an event bus adapter by name.
         * If no adapter name is provided, uses the default registered adapter.
         *
         * @param adapterName - The name of the adapter to retrieve (optional). If not provided, uses the default adapter.
         * @returns The requested event bus adapter instance
         *
         * @throws {UnregisteredAdapterError} If the specified adapter name is not registered
         * @throws {DefaultAdapterNotDefinedError} If no adapter name is provided and no default adapter is defined
         */
        use(adapterName?: TAdapters): IEventDispatcher<TEventMap>;
    };
