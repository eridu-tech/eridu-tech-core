import escapeStringRegexp from "escape-string-regexp";

import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";
import {
    OPTION,
    optionNone,
    optionSome,
    UnexpectedError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    ISharedLockAdapter,
    ISharedLockAdapterState,
    SharedLockAcquireSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
} from "@/utilities/contracts/_module-exports.js";
import type { Option } from "@/utilities/impl/core/_module-exports.js";
import type { ClientSession, Collection, CollectionOptions, Db, Document, ObjectId } from "mongodb";

/**
 * Configuration for `MongodbSharedLockAdapter`.
 * Requires a MongoDB `Db` instance.
 */
export type MongodbSharedLockAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to store shared-lock state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;
    /**
     * Name of the MongoDB collection used to store shared-lock entries.
     * @default "sharedLock"
     */
    collectionName?: string;
    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;
};

/**
 * Writer lock data stored in a MongoDB shared lock document.
 */
export type MongodbWriterLockEntryDocument = {
    /**
     * The lock ID of the current writer lock owner.
     */
    owner: string;
    /**
     * Expiration date of the writer lock. `null` when the lock does not expire.
     */
    expiration: Date | null;
};

/**
 * A single acquired reader slot stored in a MongoDB reader semaphore.
 */
export type MongodbReaderSemaphoreSlotEntryDocument = {
    /**
     * The slot ID of the reader that acquired the slot.
     */
    id: string;
    /**
     * Expiration date of the reader slot. `null` when the slot does not expire.
     */
    expiration: Date | null;
};

/**
 * Reader semaphore data stored in a MongoDB shared lock document.
 */
export type MongodbReaderSemaphoreEntryDocument = {
    /**
     * Maximum number of concurrent reader slots.
     */
    limit: number;
    /**
     * Currently acquired reader slots.
     */
    slots: Array<MongodbReaderSemaphoreSlotEntryDocument>;
};

/**
 * MongoDB document that stores the state of a single shared lock.
 */
export type MongodbSharedLockEntryDocument = {
    /**
     * MongoDB document identifier.
     */
    _id: ObjectId;
    /**
     * Unique key of the shared lock. A unique index is created on this field.
     */
    key: string;
    /**
     * Date after which the document can be removed by the TTL index.
     * `null` when the document must not expire automatically.
     */
    expiration: Date | null;
    /**
     * Writer lock data, or `null` when no writer lock is held.
     */
    writer: MongodbWriterLockEntryDocument | null;
    /**
     * Reader semaphore data, or `null` when no reader semaphore exists.
     */
    reader: MongodbReaderSemaphoreEntryDocument | null;
};

/**
 * To utilize the `MongodbSharedLockAdapter`, you must install the [`"mongodb"`](https://www.npmjs.com/package/mongodb) package.
 *
 * Note in order to use `MongodbSharedLockAdapter` correctly, ensure you use a single, consistent database across all server instances.
 */
export class MongodbSharedLockAdapter
    implements ISharedLockAdapter, IAsyncDeinitizable, IAsyncInitizable
{
    static #isSlotNotExpired = (slot: MongodbReaderSemaphoreSlotEntryDocument) =>
        slot.expiration === null || slot.expiration > new Date();

    readonly #trxCtx: Pick<ITransactionConnection<Db, ClientSession>, "client" | "transaction">;
    readonly #collection: Collection<MongodbSharedLockEntryDocument>;

    constructor(settings: MongodbSharedLockAdapterSettings) {
        const { collectionName = "sharedLock", collectionSettings, database } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#collection = this.#trxCtx.client.collection(collectionName, collectionSettings);
    }

    /**
     * Creates all related indexes.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#collection.createIndex(
            {
                key: 1,
            },
            {
                unique: true,
            },
            undefined,
        );
        await this.#collection.createIndex(
            "expiration",
            {
                expireAfterSeconds: 0,
            },
            undefined,
        );
    }

    /**
     * Removes the collection where the shared-lock keys are stored and all it's related indexes.
     * Note all shared-lock data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#collection.drop();
    }

    #updateSemaphoreExpiration(): Array<Document> {
        const hasUnexpireableSlotQuery = {
            $in: [
                null,
                {
                    $map: {
                        input: "$reader.slots",
                        as: "slot",
                        in: "$$slot.expiration",
                    },
                },
            ],
        };
        const hasNoSlotsQuery = {
            $eq: [{ $size: "$reader.slots" }, 0],
        };
        return [
            {
                $set: {
                    expiration: {
                        $cond: {
                            if: {
                                $ne: ["$reader", null],
                            },
                            then: {
                                $cond: {
                                    // Check if there is at least one unexpirable slot
                                    if: hasUnexpireableSlotQuery,
                                    // If there are at least one unexpirable slot we set the expiration to null
                                    then: null,
                                    // If all slots are expireable we set the expiration to highest expiration
                                    else: {
                                        $max: "$reader.slots.expiration",
                                    },
                                },
                            },
                            else: "$expiration",
                        },
                    },
                },
            },
            {
                $set: {
                    expiration: {
                        $cond: {
                            if: {
                                $ne: ["$reader", null],
                            },
                            then: {
                                $cond: {
                                    // Are there slots acquired
                                    if: hasNoSlotsQuery,
                                    // If there are no slots acquired we immediatley expire the semaphore
                                    then: TimeSpan.fromMinutes(1).toStartDate(),
                                    // If there are slots acquired we do nothing
                                    else: "$expiration",
                                },
                            },
                            else: "$expiration",
                        },
                    },
                },
            },
        ];
    }

    #removeWriterWhenReaderIsActive(): Array<Document> {
        return [
            {
                $set: {
                    writer: {
                        $cond: {
                            if: {
                                $ne: ["$reader", null],
                            },
                            then: null,
                            else: "$writer",
                        },
                    },
                },
            },
            ...this.#updateSemaphoreExpiration(),
        ];
    }

    async acquireWriter(key: string, lockId: string, ttl: Date | null): Promise<boolean> {
        const expiration = ttl ?? null;
        const isExpiredQuery = {
            $and: [
                {
                    $ne: ["$writer.expiration", null],
                },
                {
                    $lte: ["$writer.expiration", new Date()],
                },
            ],
        };
        const sharedLock = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                {
                    $set: {
                        key,
                        reader: {
                            $ifNull: ["$reader", null],
                        },
                        "writer.owner": {
                            $ifNull: ["$writer.owner", lockId],
                        },
                        "writer.expiration": {
                            $ifNull: ["$writer.expiration", expiration],
                        },
                        expiration: {
                            $ifNull: ["$expiration", expiration],
                        },
                    },
                },
                {
                    $set: {
                        "writer.owner": {
                            $cond: {
                                if: isExpiredQuery,
                                then: lockId,
                                else: "$writer.owner",
                            },
                        },
                        "writer.expiration": {
                            $cond: {
                                if: isExpiredQuery,
                                then: expiration,
                                else: "$writer.expiration",
                            },
                        },
                        expiration: {
                            $cond: {
                                if: isExpiredQuery,
                                then: expiration,
                                else: "$expiration",
                            },
                        },
                    },
                },
                ...this.#removeWriterWhenReaderIsActive(),
            ],
            {
                upsert: true,
                projection: {
                    _id: 0,
                    writer: 1,
                    reader: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return true;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;
        if (readerSemaphore !== null) {
            return false;
        }
        if (writerLock === null) {
            throw UnexpectedError.create(
                "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
            );
        }

        if (writerLock.owner === lockId) {
            return true;
        }
        if (writerLock.expiration === null) {
            return false;
        }
        return writerLock.expiration <= new Date();
    }

    async releaseWriter(key: string, lockId: string): Promise<boolean> {
        const isWriterActive = {
            writer: {
                $ne: null,
            },
            reader: {
                $eq: null,
            },
        };
        const isUnexpirableQuery = {
            "writer.expiration": {
                $eq: null,
            },
        };
        const isUnexpiredQuery = {
            "writer.expiration": {
                $gt: new Date(),
            },
        };
        const sharedLock = await this.#collection.findOneAndDelete(
            {
                key,
                "writer.owner": lockId,
                $or: [isWriterActive, isUnexpirableQuery, isUnexpiredQuery],
            },
            {
                projection: {
                    _id: 0,
                    writer: 1,
                    reader: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return false;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;
        if (readerSemaphore !== null) {
            return false;
        }
        if (writerLock === null) {
            throw UnexpectedError.create(
                "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
            );
        }

        const { expiration } = writerLock;
        const hasNoExpiration = expiration === null;
        if (hasNoExpiration) {
            return true;
        }

        const { owner: currentOwner } = writerLock;
        const isNotExpired = expiration > new Date();
        const isCurrentOwner = lockId === currentOwner;
        return isNotExpired && isCurrentOwner;
    }

    async refreshWriter(key: string, lockId: string, ttl: Date): Promise<boolean> {
        const now = new Date();

        const lockData = await this.#collection.findOneAndUpdate(
            {
                key,
                writer: {
                    $ne: null,
                },
                "writer.owner": lockId,
                "writer.expiration": {
                    $ne: null,
                    $gt: now,
                },
            },
            {
                $set: {
                    "writer.expiration": ttl,
                    expiration: ttl,
                },
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        return lockData !== null;
    }

    #initSemaphoreIfNotExistsStage(key: string, limit: number): Document {
        // Initialies the fields if they dont exist when upserting
        return {
            $set: {
                key,
                writer: {
                    $ifNull: ["$writer", null],
                },
                "reader.limit": {
                    $ifNull: ["$reader.limit", limit],
                },
                "reader.slots": {
                    $ifNull: ["$reader.slots", []],
                },
            },
        };
    }

    #removeExpiredSlotsStage(): Document {
        return {
            $set: {
                "reader.slots": {
                    // We filter all slots that are not expired
                    $filter: {
                        input: "$reader.slots",
                        as: "slot",
                        cond: {
                            $or: [
                                // We filter all slots that have no ttl
                                {
                                    $eq: ["$$slot.expiration", null],
                                },
                                // We filter all slots that have ttl but are not expired
                                {
                                    $gt: ["$$slot.expiration", new Date()],
                                },
                            ],
                        },
                    },
                },
            },
        };
    }

    #removeReaderWhenWriterIsActive(): Document {
        return {
            $set: {
                reader: {
                    $cond: {
                        if: {
                            $ne: ["$writer", null],
                        },
                        then: null,
                        else: "$reader",
                    },
                },
                expiration: {
                    $cond: {
                        if: {
                            $ne: ["$writer", null],
                        },
                        then: "$writer.expiration",
                        else: "$expiration",
                    },
                },
            },
        };
    }

    async acquireReader(settings: SharedLockAcquireSettings): Promise<boolean> {
        const { key, lockId, limit, ttl } = settings;
        const hasNotReachedLimitQuery = {
            $lt: [
                {
                    $size: "$reader.slots",
                },
                "$reader.limit",
            ],
        };
        const hasAlreadyAcquiredSlotQuery = {
            $not: [
                {
                    $in: [
                        lockId,
                        // We select the ids of each element in the $slots
                        {
                            $map: {
                                input: "$reader.slots",
                                as: "slot",
                                in: "$$slot.id",
                            },
                        },
                    ],
                },
            ],
        };
        const sharedLock = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                this.#initSemaphoreIfNotExistsStage(key, limit),
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        "reader.limit": {
                            $cond: {
                                if: {
                                    $eq: [
                                        {
                                            $size: "$reader.slots",
                                        },
                                        0,
                                    ],
                                },
                                then: limit,
                                else: "$reader.limit",
                            },
                        },
                    },
                },
                {
                    $set: {
                        "reader.slots": {
                            $cond: {
                                // We check if the limit is not reached and slot id does not exist
                                if: {
                                    $and: [hasNotReachedLimitQuery, hasAlreadyAcquiredSlotQuery],
                                },
                                // If the limit is not reached and slot id does not exist we append the slot
                                then: {
                                    $concatArrays: [
                                        "$reader.slots",
                                        [
                                            {
                                                id: lockId,
                                                expiration: ttl ?? null,
                                            } satisfies MongodbReaderSemaphoreSlotEntryDocument,
                                        ],
                                    ],
                                },
                                // If the limit is reached or slot id does exist we do nonthing
                                else: "$reader.slots",
                            },
                        },
                    },
                },
                ...this.#updateSemaphoreExpiration(),
                this.#removeReaderWhenWriterIsActive(),
            ],
            {
                upsert: true,
                projection: {
                    _id: 0,
                    writer: 1,
                    reader: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return true;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;
        if (writerLock !== null) {
            return false;
        }
        if (readerSemaphore === null) {
            throw UnexpectedError.create(
                "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
            );
        }

        // We need to filter out expired slots from semaphoreData to ensure the data is current.
        // The update that handles slot expiration runs after this function.
        const unexpiredSlots = readerSemaphore.slots.filter(
            MongodbSharedLockAdapter.#isSlotNotExpired,
        );
        const hasReachedLimit = unexpiredSlots.length >= readerSemaphore.limit;
        if (hasReachedLimit) {
            return false;
        }

        const hasAlreadyAcquiredSlot = unexpiredSlots.some((slot) => slot.id === lockId);
        if (hasAlreadyAcquiredSlot) {
            return true;
        }

        return true;
    }

    async releaseReader(key: string, slotId: string): Promise<boolean> {
        const sharedLock = await this.#collection.findOneAndUpdate(
            {
                key,
                writer: {
                    $eq: null,
                },
                reader: {
                    $ne: null,
                },
            },
            [
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        "reader.slots": {
                            $filter: {
                                input: "$reader.slots",
                                as: "slot",
                                cond: {
                                    $ne: ["$$slot.id", slotId],
                                },
                            },
                        },
                    },
                },
                ...this.#updateSemaphoreExpiration(),
                this.#removeReaderWhenWriterIsActive(),
            ],
            {
                projection: {
                    _id: 0,
                    writer: 1,
                    reader: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return false;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;
        if (writerLock !== null) {
            return false;
        }
        if (readerSemaphore === null) {
            throw UnexpectedError.create(
                "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
            );
        }

        const hasSlot = readerSemaphore.slots.some(
            (slot) => slot.id === slotId && MongodbSharedLockAdapter.#isSlotNotExpired(slot),
        );
        if (hasSlot) {
            return true;
        }

        return false;
    }

    async refreshReader(key: string, slotId: string, ttl: Date): Promise<boolean> {
        const isExpireableQuery = {
            $ne: ["$$slot.expiration", null],
        };
        const isUnexpiredQuery = {
            $gt: ["$$slot.expiration", new Date()],
        };
        const sharedLock = await this.#collection.findOneAndUpdate(
            {
                key,
                writer: {
                    $eq: null,
                },
                reader: {
                    $ne: null,
                },
            },
            [
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        "reader.slots": {
                            $map: {
                                input: "$reader.slots",
                                as: "slot",
                                in: {
                                    $cond: {
                                        if: {
                                            $and: [
                                                {
                                                    $eq: ["$$slot.id", slotId],
                                                },
                                                isExpireableQuery,
                                                isUnexpiredQuery,
                                            ],
                                        },
                                        then: {
                                            id: "$$slot.id",
                                            expiration: ttl,
                                        },
                                        else: "$$slot",
                                    },
                                },
                            },
                        },
                    },
                },
                ...this.#updateSemaphoreExpiration(),
                this.#removeReaderWhenWriterIsActive(),
            ],
            {
                projection: {
                    _id: 0,
                    reader: 1,
                    writer: 1,
                },
                returnDocument: "after",
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return false;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;
        if (writerLock !== null) {
            return false;
        }
        if (readerSemaphore === null) {
            throw UnexpectedError.create(
                "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
            );
        }

        const hasRefreshed = readerSemaphore.slots
            .filter(MongodbSharedLockAdapter.#isSlotNotExpired)
            .some((slot) => slot.id === slotId && slot.expiration !== null);
        return hasRefreshed;
    }

    async forceRelease(key: string): Promise<boolean> {
        const sharedLock = await this.#collection.findOneAndDelete(
            {
                key,
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return false;
        }
        const { writer: writerLock, reader: readerSemaphore } = sharedLock;

        if (writerLock !== null && writerLock.expiration === null) {
            return true;
        }

        if (writerLock !== null && writerLock.expiration !== null) {
            const isNotExpired = writerLock.expiration >= new Date();
            return isNotExpired;
        }

        if (readerSemaphore !== null) {
            const unexpiredSlots = readerSemaphore.slots.filter(
                MongodbSharedLockAdapter.#isSlotNotExpired,
            );

            return unexpiredSlots.length > 0;
        }

        throw UnexpectedError.create(
            "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
        );
    }

    static #extractWriterState(
        reader: MongodbReaderSemaphoreEntryDocument | null,
        writer: MongodbWriterLockEntryDocument | null,
    ): Option<ISharedLockAdapterState | null> {
        if (reader === null && writer !== null && writer.expiration === null) {
            return optionSome({
                reader: null,
                writer: {
                    owner: writer.owner,
                    expiration: writer.expiration,
                },
            });
        }
        if (
            reader === null &&
            writer !== null &&
            writer.expiration !== null &&
            writer.expiration <= new Date()
        ) {
            return optionSome(null);
        }
        if (writer !== null) {
            return optionSome({
                reader: null,
                writer: {
                    owner: writer.owner,
                    expiration: writer.expiration,
                },
            });
        }
        return optionNone();
    }

    static #extractReaderState(
        reader: MongodbReaderSemaphoreEntryDocument | null,
        writer: MongodbWriterLockEntryDocument | null,
    ): Option<ISharedLockAdapterState | null> {
        const unexpiredSlots = reader?.slots.filter((slot) => {
            return slot.expiration === null || slot.expiration > new Date();
        });
        if (
            writer === null &&
            reader !== null &&
            unexpiredSlots !== undefined &&
            unexpiredSlots.length === 0
        ) {
            return optionSome(null);
        }
        if (writer === null && reader !== null && unexpiredSlots !== undefined) {
            return optionSome({
                writer: null,
                reader: {
                    limit: reader.limit,
                    acquiredSlots: new Map(
                        unexpiredSlots.map((slot) => [slot.id, slot.expiration] as const),
                    ),
                },
            });
        }
        return optionNone();
    }

    async getState(key: string): Promise<ISharedLockAdapterState | null> {
        const sharedLock = await this.#collection.findOne(
            { key },
            {
                projection: {
                    _id: 0,
                    reader: 1,
                    writer: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (sharedLock === null) {
            return null;
        }

        const { writer, reader } = sharedLock;

        const writerState = MongodbSharedLockAdapter.#extractWriterState(reader, writer);
        if (writerState.type === OPTION.SOME) {
            return writerState.value;
        }

        const readerState = MongodbSharedLockAdapter.#extractReaderState(reader, writer);
        if (readerState.type === OPTION.SOME) {
            return readerState.value;
        }

        throw UnexpectedError.create(
            "Invalid ISharedLockAdapterState, expected either the writer field must be defined, but not both.",
        );
    }

    async removeByPrefix(prefix: string): Promise<void> {
        if (prefix === "") {
            await this.#collection.deleteMany(
                {},
                {
                    session: this.#trxCtx.transaction ?? undefined,
                },
            );
            return;
        }
        await this.#collection.deleteMany(
            {
                key: {
                    $regex: new RegExp(`^${escapeStringRegexp(prefix)}`),
                },
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
    }
}
