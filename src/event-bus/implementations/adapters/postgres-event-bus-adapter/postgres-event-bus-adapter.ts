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
import {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    SuperJsonSerde,
} from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/_module-exports.js";
import { callInvocable } from "@/utilities/_module-exports.js";
import { UnexpectedError } from "@/utilities/errors.js";

import type { Client, Notification } from "pg";

import type {
    BaseEvent,
    EventListenerFn,
    IEventBusAdapter,
} from "@/event-bus/contracts/_module-exports.js";
import type { EventWithContext } from "@/event-bus/implementations/adapters/_shared/_module.js";
import type {
    ContextEntry,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    Invocable,
    Promisable,
} from "@/utilities/_module-exports.js";

/**
 * Configuration for `PostgresEventBusAdapter`.
 * Requires a Postgres client and a serde for serialising event payloads.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Adapters
 */
export type PostgresEventBusAdapterSettings = {
    /**
     * The Postgres client instance used for `LISTEN`/`NOTIFY` messaging.
     */
    client: Client;

    /**
     * Serde instance for serializing and deserializing event payloads to and from strings.
     */
    serde: ISerde<string>;

    /**
     * The channel name hashed by {@link hash | `hash`} to produce the PostgreSQL
     * channel used for `LISTEN`/`NOTIFY` messaging.
     *
     * @default "eridu_tech_event_bus"
     */
    channelName?: string;

    /**
     * Produces the channel name actually used for `LISTEN`/`NOTIFY`.
     *
     * Useful for mapping a long or dynamic channel name onto a PostgreSQL
     * identifier of at most 63 bytes.
     *
     * @default
     * ```ts
     * (channelName) => channelName
     * ```
     */
    hash?: Invocable<[channelName: string], Promisable<string>>;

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
 * @internal
 */
type PostgresEventBusMessage = {
    eventName: string;
    eventData: BaseEvent;
    context?: Array<ContextEntry>;
};

/**
 * The `PostgresEventBusAdapter` uses a single PostgreSQL `LISTEN`/`NOTIFY` channel to dispatch events.
 * The channel is only listened to while the adapter has at least one listener, and every notification carries the event name alongside the event payload.
 * To utilize the `PostgresEventBusAdapter`, you must install the [`"pg"`](https://www.npmjs.com/package/pg) package and supply a {@link ISerde | `ISerde`}, with a {@link SuperJsonSerde | `SuperJsonSerde`}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/postgres-event-bus-adapter"`
 * @group Adapters
 */
export class PostgresEventBusAdapter
    implements IEventBusAdapter, IAsyncDeinitizable
{
    readonly #serde: ISerde<string>;
    readonly #client: Client;
    readonly #eventEmitter = new EventEmitter();
    readonly #transactionHooks: ITransactionHooks;
    readonly #executionContext: IExecutionContext;
    readonly #hash: Invocable<[channelName: string], Promisable<string>>;
    readonly #configuredChannelName: string;
    /**
     * Channel name resolution state.
     */
    readonly #channel = {
        name: null as string | null,
        namePromise: null as Promise<string> | null,
    };
    #isDeInitialized = false;

    static #isPostgresEventBusMessage(
        value: unknown,
    ): value is PostgresEventBusMessage {
        if (typeof value !== "object" || value === null) {
            return false;
        }
        const { eventName, eventData, context } = value as {
            eventName?: unknown;
            eventData?: unknown;
            context?: unknown;
        };
        return (
            typeof eventName === "string" &&
            typeof eventData === "object" &&
            eventData !== null &&
            (context === undefined || Array.isArray(context))
        );
    }

    constructor(settings: PostgresEventBusAdapterSettings) {
        const {
            client,
            serde,
            channelName = "eridu_tech_event_bus",
            hash = (value) => value,
            transactionHooks = TransactionContext.noOp(null),
            executionContext = new ExecutionContext({
                adapter: new NoOpExecutionContextAdapter(),
            }),
        } = settings;

        this.#transactionHooks = transactionHooks;
        this.#executionContext = executionContext;
        this.#hash = hash;
        this.#configuredChannelName = channelName;
        this.#client = client;
        this.#serde = serde;

        this.#client.on("notification", this.#postgresListener);
    }

    #getChannelName(): Promise<string> {
        if (this.#channel.namePromise === null) {
            this.#channel.namePromise = (async (): Promise<string> => {
                const channelName = await callInvocable(
                    this.#hash,
                    this.#configuredChannelName,
                );
                this.#channel.name = channelName;
                return channelName;
            })();
        }
        return this.#channel.namePromise;
    }

    #totalListenerCount(): number {
        let count = 0;
        for (const eventName of this.#eventEmitter.eventNames()) {
            count += this.#eventEmitter.listenerCount(eventName);
        }
        return count;
    }

    #postgresListener = (notification: Notification): void => {
        if (notification.channel !== this.#channel.name) {
            return;
        }
        if (notification.payload === undefined) {
            throw UnexpectedError.create(
                "Postgres notification is missing a payload",
            );
        }
        const message = this.#serde.deserialize<unknown>(notification.payload);
        if (!PostgresEventBusAdapter.#isPostgresEventBusMessage(message)) {
            throw UnexpectedError.create(
                "Postgres notification is not a valid event bus message",
            );
        }
        const eventWithContext: EventWithContext = {
            event: message.eventData,
            context: message.context ?? [],
        };
        restoreContext(eventWithContext.context, this.#executionContext, () => {
            this.#eventEmitter.emit(message.eventName, eventWithContext.event);
        });
    };

    async #open(): Promise<void> {
        const channelName = await this.#getChannelName();
        await this.#client.query(
            `LISTEN ${this.#client.escapeIdentifier(channelName)}`,
        );
    }

    async addListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        if (this.#totalListenerCount() === 0) {
            await this.#open();
        }

        this.#eventEmitter.on(eventName, listener);
    }

    async #close(): Promise<void> {
        const channelName = await this.#getChannelName();
        await this.#client.query(
            `UNLISTEN ${this.#client.escapeIdentifier(channelName)}`,
        );
    }

    async removeListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        this.#eventEmitter.off(eventName, listener);

        if (this.#totalListenerCount() === 0) {
            await this.#close();
        }
    }

    dispatch(eventName: string, eventData: BaseEvent): Promise<void> {
        const eventWithContext: EventWithContext = {
            event: eventData,
            context: serializeContext(this.#executionContext),
        };
        return this.#transactionHooks.afterCommit(async () => {
            const channelName = await this.#getChannelName();
            const message: PostgresEventBusMessage = {
                eventName,
                eventData: eventWithContext.event,
                ...(eventWithContext.context.length > 0
                    ? { context: eventWithContext.context }
                    : {}),
            };
            await this.#client.query("SELECT pg_notify($1, $2)", [
                channelName,
                this.#serde.serialize(message),
            ]);
        });
    }

    /**
     * Removes all internal listeners, detaches the notification handler and
     * stops listening on the configured channel.
     */
    async deInit(): Promise<void> {
        if (this.#isDeInitialized) {
            return;
        }
        this.#isDeInitialized = true;

        const isListening = this.#totalListenerCount() > 0;
        this.#client.removeListener("notification", this.#postgresListener);
        this.#eventEmitter.removeAllListeners();
        if (isListening) {
            await this.#close();
        }
    }
}
