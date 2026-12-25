import escapeStringRegexp from "escape-string-regexp";

import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type {
    ISemaphoreAdapter,
    ISemaphoreAdapterState,
    SemaphoreAcquireSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
} from "@/utilities/contracts/_module-exports.js";
import type { Document, Collection, CollectionOptions, Db, ObjectId, ClientSession } from "mongodb";

/**
 * A single acquired slot stored inside a semaphore document.
 */
export type MongodbSemaphoreSlotEntryDocument = {
    /**
     * Unique identifier of the slot holder.
     */
    id: string;
    /**
     * Slot expiration date. `null` means the slot never expires.
     */
    expiration: Date | null;
};

/**
 * Shape of a document in the MongoDB collection used by {@link MongodbSemaphoreAdapter}.
 */
export type MongodbSemaphoreEntryDocument = {
    /**
     * MongoDB document identifier assigned by the driver.
     */
    _id: ObjectId;
    /**
     * Unique semaphore key.
     */
    key: string;
    /**
     * Maximum number of slots that can be held at the same time.
     */
    limit: number;
    /**
     * Acquired slots currently stored on the document.
     */
    slots: Array<MongodbSemaphoreSlotEntryDocument>;
    /**
     * Document expiration used by the TTL index. `null` means the document never expires.
     */
    expiration: Date | null;
};

/**
 * Configuration for `MongodbSemaphoreAdapter`.
 * Requires a MongoDB `Db` instance.
 */
export type MongodbSemaphoreAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to store semaphore state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;
    /**
     * Name of the MongoDB collection used to store semaphore entries.
     * @default "semaphore"
     */
    collectionName?: string;
    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;
};

/**
 * To utilize the `MongodbSemaphoreAdapter`, you must install the `"mongodb"` package.
 *
 * Note in order to use `MongodbSemaphoreAdapter` correctly, ensure you use a single, consistent database across all server instances.
 */
export class MongodbSemaphoreAdapter
    implements ISemaphoreAdapter, IAsyncDeinitizable, IAsyncInitizable
{
    static #isSlotNotExpired = (slot: MongodbSemaphoreSlotEntryDocument) =>
        slot.expiration === null || slot.expiration > new Date();

    readonly #trxCtx: Pick<ITransactionConnection<Db, ClientSession>, "client" | "transaction">;
    readonly #collection: Collection<MongodbSemaphoreEntryDocument>;

    constructor(settings: MongodbSemaphoreAdapterSettings) {
        const { collectionName = "semaphore", collectionSettings, database } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#collection = this.#trxCtx.client.collection(collectionName, collectionSettings);
    }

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
     * Removes the collection where the semaphore keys are stored and all it's related indexes.
     * Note all semaphore data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#collection.drop();
    }

    #initSemaphoreIfNotExistsStage(key: string, limit: number): Document {
        // Initialies the fields if they dont exist when upserting
        return {
            $set: {
                key,
                limit: {
                    $ifNull: ["$limit", limit],
                },
                slots: {
                    $ifNull: ["$slots", []],
                },
            },
        };
    }

    #removeExpiredSlotsStage(): Document {
        return {
            $set: {
                slots: {
                    // We filter all slots that are not expired
                    $filter: {
                        input: "$slots",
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

    #updateSemaphoreExpiration(): Array<Document> {
        const hasUnexpireableSlotQuery = {
            $in: [
                null,
                {
                    $map: {
                        input: "$slots",
                        as: "slot",
                        in: "$$slot.expiration",
                    },
                },
            ],
        };
        const hasNoSlotsQuery = {
            $eq: [{ $size: "$slots" }, 0],
        };
        return [
            {
                $set: {
                    expiration: {
                        $cond: {
                            // Check if there is at least one unexpirable slot
                            if: hasUnexpireableSlotQuery,
                            // If there are at least one unexpirable slot we set the expiration to null
                            then: null,
                            // If all slots are expireable we set the expiration to highest expiration
                            else: {
                                $max: "$slots.expiration",
                            },
                        },
                    },
                },
            },
            {
                $set: {
                    expiration: {
                        $cond: {
                            // Are there slots acquired
                            if: hasNoSlotsQuery,
                            // If there are no slots acquired we immediatley expire the semaphore
                            then: TimeSpan.fromMinutes(1).toStartDate(),
                            // If there are slots acquired we do nothing
                            else: "$expiration",
                        },
                    },
                },
            },
        ];
    }

    async acquire(settings: SemaphoreAcquireSettings): Promise<boolean> {
        const { key, slotId, limit, ttl } = settings;
        const hasNotReachedLimitQuery = {
            $lt: [
                {
                    $size: "$slots",
                },
                "$limit",
            ],
        };
        const hasAlreadyAcquiredSlotQuery = {
            $not: [
                {
                    $in: [
                        slotId,
                        // We select the ids of each element in the $slots
                        {
                            $map: {
                                input: "$slots",
                                as: "slot",
                                in: "$$slot.id",
                            },
                        },
                    ],
                },
            ],
        };
        const semaphoreData = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                this.#initSemaphoreIfNotExistsStage(key, limit),
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        limit: {
                            $cond: {
                                if: {
                                    $eq: [
                                        {
                                            $size: "$slots",
                                        },
                                        0,
                                    ],
                                },
                                then: limit,
                                else: "$limit",
                            },
                        },
                    },
                },
                {
                    $set: {
                        slots: {
                            $cond: {
                                // We check if the limit is not reached and slotId does not exist
                                if: {
                                    $and: [hasNotReachedLimitQuery, hasAlreadyAcquiredSlotQuery],
                                },
                                // If the limit is not reached and slot id does not exist we append the slot
                                then: {
                                    $concatArrays: [
                                        "$slots",
                                        [
                                            {
                                                id: slotId,
                                                expiration: ttl ?? null,
                                            } satisfies MongodbSemaphoreSlotEntryDocument,
                                        ],
                                    ],
                                },
                                // If the limit is reached or slot id does exist we do nonthing
                                else: "$slots",
                            },
                        },
                    },
                },
                ...this.#updateSemaphoreExpiration(),
            ],
            {
                upsert: true,
                projection: {
                    _id: 0,
                    limit: 1,
                    slots: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (semaphoreData === null) {
            return true;
        }

        // We need to filter out expired slots from semaphoreData to ensure the data is current.
        // The update that handles slot expiration runs after this function.
        const unexpiredSlots = semaphoreData.slots.filter(
            MongodbSemaphoreAdapter.#isSlotNotExpired,
        );
        const hasReachedLimit = unexpiredSlots.length >= semaphoreData.limit;
        if (hasReachedLimit) {
            return false;
        }

        const hasAlreadyAcquiredSlot = unexpiredSlots.some((slot) => slot.id === slotId);
        if (hasAlreadyAcquiredSlot) {
            return true;
        }

        return true;
    }

    async release(key: string, slotId: string): Promise<boolean> {
        const semaphoreData = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        slots: {
                            $filter: {
                                input: "$slots",
                                as: "slot",
                                cond: {
                                    $ne: ["$$slot.id", slotId],
                                },
                            },
                        },
                    },
                },
                ...this.#updateSemaphoreExpiration(),
            ],
            {
                projection: {
                    _id: 0,
                    slots: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (semaphoreData === null) {
            return false;
        }

        const hasSlot = semaphoreData.slots.some(
            (slot) => slot.id === slotId && MongodbSemaphoreAdapter.#isSlotNotExpired(slot),
        );
        if (hasSlot) {
            return true;
        }

        return false;
    }

    async forceReleaseAll(key: string): Promise<boolean> {
        const semaphoreData = await this.#collection.findOneAndDelete(
            {
                key,
            },
            {
                projection: { _id: 0, slots: 1 },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (semaphoreData === null) {
            return false;
        }
        const unexpiredSlots = semaphoreData.slots.filter(
            MongodbSemaphoreAdapter.#isSlotNotExpired,
        );

        return unexpiredSlots.length > 0;
    }

    async refresh(key: string, slotId: string, ttl: Date): Promise<boolean> {
        const isExpireableQuery = {
            $ne: ["$$slot.expiration", null],
        };
        const isUnexpiredQuery = {
            $gt: ["$$slot.expiration", new Date()],
        };
        const semaphoreData = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                this.#removeExpiredSlotsStage(),
                {
                    $set: {
                        slots: {
                            $map: {
                                input: "$slots",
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
            ],
            {
                projection: {
                    _id: 0,
                    slots: 1,
                },
                returnDocument: "after",
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (semaphoreData === null) {
            return false;
        }

        const hasRefreshed = semaphoreData.slots
            .filter(MongodbSemaphoreAdapter.#isSlotNotExpired)
            .some((slot) => slot.id === slotId && slot.expiration !== null);
        return hasRefreshed;
    }

    async getState(key: string): Promise<ISemaphoreAdapterState | null> {
        const semaphore = await this.#collection.findOne(
            { key },
            {
                projection: {
                    _id: 0,
                    slots: 1,
                    limit: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (semaphore === null) {
            return null;
        }
        const unexpiredSlots = semaphore.slots.filter((slot) => {
            return slot.expiration === null || slot.expiration > new Date();
        });
        if (unexpiredSlots.length === 0) {
            return null;
        }
        const unexpiredSlotsAsMap = new Map(
            unexpiredSlots.map((slot) => [slot.id, slot.expiration] as const),
        );
        return {
            limit: semaphore.limit,
            acquiredSlots: unexpiredSlotsAsMap,
        };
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
