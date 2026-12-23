/**
 * @module EventBus
 */

import { resolveInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { EventListener, EventListenerFn } from "@/event-bus/contracts/_module-exports.js";

/**
 * @internal
 */
export class ListenerStore {
    readonly #listenerMap: Map<string, Map<EventListener<never>, EventListenerFn<never>>>;

    constructor(
        listenerMap = new Map<string, Map<EventListener<never>, EventListenerFn<never>>>(),
    ) {
        this.#listenerMap = listenerMap;
    }

    /**
     * Retrieves the listener if it exists. If the listener doesnt exists it will be added then retrieved.
     */
    getOrAdd<TInput>(
        eventName: string,
        listener: EventListener<TInput>,
        listenerWrapper: EventListenerFn<TInput>,
    ): EventListenerFn<TInput> {
        let eventMap = this.#listenerMap.get(eventName);
        if (eventMap === undefined) {
            eventMap = new Map();
            this.#listenerMap.set(eventName, eventMap);
        }

        const listenerKey = listener as unknown as EventListener<never>;
        let listenerFn_ = eventMap.get(listenerKey);
        if (listenerFn_ === undefined) {
            listenerFn_ = resolveInvocable(listenerWrapper) as unknown as EventListenerFn<never>;
            eventMap.set(listenerKey, listenerFn_);
        }

        return listenerFn_ as unknown as EventListenerFn<TInput>;
    }

    /**
     * Retrieves the listener if it exists otherwise null is returned.
     * If the listener exists it will be removed.
     */
    getAndRemove<TInput>(
        eventName: string,
        listener: EventListener<TInput>,
    ): EventListenerFn<TInput> | null {
        const eventMap = this.#listenerMap.get(eventName);
        if (eventMap === undefined) {
            return null;
        }

        const listenerKey = listener as unknown as EventListener<never>;
        const listenerFn = eventMap.get(listenerKey);
        if (listenerFn === undefined) {
            return null;
        }

        eventMap.delete(listenerKey);
        if (eventMap.size === 0) {
            this.#listenerMap.delete(eventName);
        }

        return listenerFn as unknown as EventListenerFn<TInput>;
    }
}
