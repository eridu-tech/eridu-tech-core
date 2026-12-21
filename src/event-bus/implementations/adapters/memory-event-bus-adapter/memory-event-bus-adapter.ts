/**
 * @module EventBus
 */

import { EventEmitter } from "eventemitter3";

import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import {
    ExecutionContext,
    restoreContext,
    serializeContext,
} from "@/execution-context/implementations/derivables/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/_module-exports.js";

import type {
    BaseEvent,
    EventListenerFn,
    IEventBusAdapter,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    IEventBus,
} from "@/event-bus/contracts/_module-exports.js";
import type { EventWithContext } from "@/event-bus/implementations/adapters/_shared/_module.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";
import type { IDeinitizable } from "@/utilities/_module-exports.js";

/**
 * Configuration for the `MemoryEventBusAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus"`
 * @group Adapters
 */
export type MemoryEventBusAdapterSettings = {
    /**
     * The {@link EventEmitter | `EventEmitter`} used to hold listeners and emit events.
     *
     * @default new EventEmitter()
     */
    eventEmitter?: EventEmitter;

    /**
     * The {@link ITransactionHooks | `ITransactionHooks`} that dispatches events after the
     * active transaction commits. Without it, events are dispatched immediately.
     *
     * @default TransactionContext.noOp(null)
     */
    transactionHooks?: ITransactionHooks;

    /**
     * Execution context used to propagate values across dispatched events.
     */
    executionContext?: IExecutionContext;
};

/**
 * The `MemoryEventBusAdapter` is used for easily faking{@link IEventBus | `IEventBus`} for testing.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus"`
 * @group Adapters
 */
export class MemoryEventBusAdapter implements IEventBusAdapter, IDeinitizable {
    readonly #eventEmitter: EventEmitter;
    readonly #transactionHooks: ITransactionHooks;
    readonly #executionContext: IExecutionContext;
    readonly #wrappedListeners = new Map<
        string,
        Map<
            EventListenerFn<BaseEvent>,
            Array<EventListenerFn<EventWithContext>>
        >
    >();

    /**
     * You can also provide an {@link EventEmitter | `EventEmitter`} that will be used dispatching the events in memory.
     */
    constructor(settings: MemoryEventBusAdapterSettings = {}) {
        const {
            eventEmitter = new EventEmitter(),
            transactionHooks = TransactionContext.noOp(null),
            executionContext = new ExecutionContext({
                adapter: new NoOpExecutionContextAdapter(),
            }),
        } = settings;

        this.#transactionHooks = transactionHooks;
        this.#eventEmitter = eventEmitter;
        this.#executionContext = executionContext;
    }

    deInit(): void {
        this.#eventEmitter.removeAllListeners();
        this.#wrappedListeners.clear();
    }

    #wrapListener(
        listener: EventListenerFn<BaseEvent>,
    ): EventListenerFn<EventWithContext> {
        return (eventWithContext) => {
            restoreContext(
                eventWithContext.context,
                this.#executionContext,
                () => {
                    listener(eventWithContext.event);
                },
            );
        };
    }

    addListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        const wrappedListener = this.#wrapListener(listener);
        const listenerMap =
            this.#wrappedListeners.get(eventName) ??
            new Map<
                EventListenerFn<BaseEvent>,
                Array<EventListenerFn<EventWithContext>>
            >();
        const wrappedListeners: Array<EventListenerFn<EventWithContext>> =
            listenerMap.get(listener) ?? [];
        wrappedListeners.push(wrappedListener);
        listenerMap.set(listener, wrappedListeners);
        this.#wrappedListeners.set(eventName, listenerMap);
        this.#eventEmitter.on(eventName, wrappedListener);
        return Promise.resolve();
    }

    removeListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        const listenerMap = this.#wrappedListeners.get(eventName);
        const wrappedListeners = listenerMap?.get(listener);
        if (wrappedListeners !== undefined) {
            for (const wrappedListener of wrappedListeners) {
                this.#eventEmitter.off(eventName, wrappedListener);
            }
            listenerMap?.delete(listener);
        }
        if (listenerMap?.size === 0) {
            this.#wrappedListeners.delete(eventName);
        }
        return Promise.resolve();
    }

    dispatch(eventName: string, eventData: BaseEvent): Promise<void> {
        const eventWithContext: EventWithContext = {
            event: eventData,
            context: serializeContext(this.#executionContext),
        };
        return this.#transactionHooks.afterCommit(() => {
            this.#eventEmitter.emit(eventName, eventWithContext);
        });
    }
}
