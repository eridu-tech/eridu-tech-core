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
    }

    addListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        this.#eventEmitter.on(eventName, listener);
        return Promise.resolve();
    }

    removeListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        this.#eventEmitter.off(eventName, listener);
        return Promise.resolve();
    }

    dispatch(eventName: string, eventData: BaseEvent): Promise<void> {
        const context = serializeContext(this.#executionContext);
        return this.#transactionHooks.afterCommit(() => {
            restoreContext(context, this.#executionContext, () => {
                this.#eventEmitter.emit(eventName, eventData);
            });
        });
    }
}
