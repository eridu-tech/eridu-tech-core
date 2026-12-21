/**
 * @module EventBus
 */

import { EventEmitter } from "eventemitter3";
import { ObjectId } from "mongodb";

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
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    resolveTransactionAware,
    TransactionContext,
} from "@/transaction-context/implementations/derivables/_module-exports.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    ChangeStream,
    ChangeStreamDocument,
    ChangeStreamOptions,
    ClientSession,
    Collection,
    CollectionOptions,
    Db,
} from "mongodb";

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
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    ITransactionHooks,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
} from "@/utilities/_module-exports.js";

/**
 * Configuration for `MongodbEventBusAdapter`.
 * Requires a MongoDB `Db` instance and a serde for serialising event payloads.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Adapters
 */
export type MongodbEventBusAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to insert dispatched events and
     * to watch the collection for dispatched events.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;

    /**
     * Serde instance for serializing and deserializing event payloads to and from strings.
     */
    serde: ISerde<string>;

    /**
     * Name of the MongoDB collection used to store dispatched events.
     *
     * @default "eventBus"
     */
    collectionName?: string;

    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;

    /**
     * Options for the change stream that watches the collection for inserted
     * event documents.
     */
    changeStreamSettings?: ChangeStreamOptions;

    /**
     * How long event documents are kept before MongoDB deletes them, measured
     * from `sendAt`. Must be in seconds.
     *
     * @default TimeSpan.fromSeconds(0)
     */
    expireAfterSeconds?: ITimeSpan;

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
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Adapters
 */
export type MongodbEventDocument = {
    _id: ObjectId;
    eventName: string;
    eventData: string;
    context?: string;
    sendAt: Date;
};

/**
 * The `MongodbEventBusAdapter` relies on MongoDB change streams.
 * `dispatch` inserts an event document into a collection and listeners are
 * notified through a change stream watching that collection, so every adapter
 * instance connected to the same database and collection receives the event.
 * To utilize the `MongodbEventBusAdapter`, you must install the [`"mongodb"`](https://www.npmjs.com/package/mongodb) package, run MongoDB as a replica set and supply a {@link ISerde | `ISerde`}, with a {@link SuperJsonSerde | `SuperJsonSerde`}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/mongodb-event-bus-adapter"`
 * @group Adapters
 */
export class MongodbEventBusAdapter
    implements IEventBusAdapter, IAsyncInitizable, IAsyncDeinitizable
{
    readonly #trxCtx: Pick<
        ITransactionConnection<Db, ClientSession>,
        "client" | "transaction" | "isInTransaction"
    >;
    readonly #serde: ISerde<string>;
    readonly #collection: Collection<MongodbEventDocument>;
    readonly #eventEmitter = new EventEmitter();
    readonly #transactionHooks: ITransactionHooks;
    readonly #executionContext: IExecutionContext;
    readonly #changeStreamSettings: ChangeStreamOptions | undefined;
    #changeStream: ChangeStream<MongodbEventDocument> | null = null;
    readonly #expireAfterSeconds: TimeSpan;
    #consumePromise: Promise<void> | null = null;

    constructor(settings: MongodbEventBusAdapterSettings) {
        const {
            database,
            serde,
            expireAfterSeconds = TimeSpan.fromSeconds(0),
            collectionName = "eventBus",
            collectionSettings,
            changeStreamSettings,
            transactionHooks = TransactionContext.noOp(null),
            executionContext = new ExecutionContext({
                adapter: new NoOpExecutionContextAdapter(),
            }),
        } = settings;

        this.#changeStreamSettings = changeStreamSettings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#transactionHooks = transactionHooks;
        this.#executionContext = executionContext;
        this.#collection = this.#trxCtx.client.collection(
            collectionName,
            collectionSettings,
        );
        this.#serde = serde;
        this.#expireAfterSeconds = TimeSpan.fromTimeSpan(expireAfterSeconds);
    }

    async #close(): Promise<void> {
        await this.#changeStream?.close();
        this.#consumePromise = null;
    }

    async deInit(): Promise<void> {
        await this.#close();
        this.#eventEmitter.removeAllListeners();
    }

    async init(): Promise<void> {
        // MongoDB will remove event documents every minute once they're inserted.
        await this.#collection.createIndex("sendAt", {
            expireAfterSeconds: this.#expireAfterSeconds.toSeconds(),
        });
    }

    #mongodbListener = (
        document: ChangeStreamDocument<MongodbEventDocument>,
    ): void => {
        if (document.operationType !== "insert") {
            return;
        }
        const { eventName, eventData, context } = document.fullDocument;
        const eventWithContext: EventWithContext = {
            event: this.#serde.deserialize<BaseEvent>(eventData),
            context:
                context === undefined
                    ? []
                    : this.#serde.deserialize<Array<ContextEntry>>(context),
        };
        restoreContext(eventWithContext.context, this.#executionContext, () => {
            this.#eventEmitter.emit(eventName, eventWithContext.event);
        });
    };

    async #consume(
        first: ChangeStreamDocument<MongodbEventDocument> | null,
    ): Promise<void> {
        if (first !== null) {
            this.#mongodbListener(first);
        }

        if (this.#changeStream === null) {
            return;
        }

        for await (const change of this.#changeStream) {
            this.#mongodbListener(change);
        }
    }

    #totalListenerCount(): number {
        let count = 0;
        for (const eventName of this.#eventEmitter.eventNames()) {
            count += this.#eventEmitter.listenerCount(eventName);
        }
        return count;
    }

    async #open(): Promise<void> {
        this.#changeStream = this.#collection.watch<MongodbEventDocument>(
            [
                {
                    $match: {
                        operationType: "insert",
                    },
                },
            ],
            this.#changeStreamSettings,
        );
        const initialDocument = await this.#changeStream.tryNext();
        this.#consumePromise = this.#consume(initialDocument).catch(() => {});
    }

    async addListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        if (this.#totalListenerCount() === 0 && this.#consumePromise === null) {
            await this.#open();
        }

        this.#eventEmitter.on(eventName, listener);
    }

    async removeListener(
        eventName: string,
        listener: EventListenerFn<BaseEvent>,
    ): Promise<void> {
        this.#eventEmitter.off(eventName, listener);

        if (
            this.#totalListenerCount() === 0 &&
            this.#changeStream &&
            !this.#changeStream.closed
        ) {
            await this.#close();
        }
    }

    async #dispatch(
        eventName: string,
        eventWithContext: EventWithContext,
    ): Promise<void> {
        const insertResult = await this.#collection.insertOne(
            {
                _id: new ObjectId(),
                eventName,
                eventData: this.#serde.serialize(eventWithContext.event),
                sendAt: new Date(),
                ...(eventWithContext.context.length > 0
                    ? {
                          context: this.#serde.serialize(
                              eventWithContext.context,
                          ),
                      }
                    : {}),
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (!insertResult.acknowledged) {
            throw UnexpectedError.create(
                "Mongodb insertion was not acknowledged",
            );
        }
    }

    async dispatch(eventName: string, eventData: BaseEvent): Promise<void> {
        const eventWithContext: EventWithContext = {
            event: eventData,
            context: serializeContext(this.#executionContext),
        };
        // is in mongodb transaction join instead.
        if (this.#trxCtx.isInTransaction) {
            await this.#dispatch(eventName, eventWithContext);
            return;
        }
        return this.#transactionHooks.afterCommit(async () => {
            await this.#dispatch(eventName, eventWithContext);
        });
    }
}
