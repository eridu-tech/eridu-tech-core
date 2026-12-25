import escapeStringRegexp from "escape-string-regexp";

import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type { ILockAdapter, ILockAdapterState } from "@/lock/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
} from "@/utilities/contracts/_module-exports.js";
import type { ClientSession, Collection, CollectionOptions, Db, ObjectId } from "mongodb";

/**
 * Configuration for `MongodbLockAdapter`.
 * Requires a MongoDB `Db` instance.
 */
export type MongodbLockAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to store lock state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;
    /**
     * Name of the MongoDB collection used to store lock entries.
     * @default "lock"
     */
    collectionName?: string;
    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;
};

/**
 * Shape of a lock entry stored in the MongoDB collection.
 */
export type MongodbLockEntryDocument = {
    /**
     * The MongoDB document identifier.
     */
    _id: ObjectId;
    /**
     * The lock key. A unique index is created on this field.
     */
    key: string;
    /**
     * The identifier of the lock holder.
     */
    owner: string;
    /**
     * Expiration date. `null` means the lock never expires. An index removes expired entries.
     */
    expiration: Date | null;
};

/**
 * To utilize the `MongodbLockAdapter`, you must install the [`"mongodb"`](https://www.npmjs.com/package/mongodb) package.
 *
 * Note in order to use `MongodbLockAdapter` correctly, ensure you use a single, consistent database across all server instances.
 */
export class MongodbLockAdapter implements ILockAdapter, IAsyncDeinitizable, IAsyncInitizable {
    readonly #trxCtx: Pick<ITransactionConnection<Db, ClientSession>, "client" | "transaction">;
    readonly #collection: Collection<MongodbLockEntryDocument>;

    constructor(settings: MongodbLockAdapterSettings) {
        const { collectionName = "lock", collectionSettings, database } = settings;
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
     * Removes the collection where the lock keys are stored and all it's related indexes.
     * Note all lock data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#collection.drop();
    }

    async acquire(key: string, lockId: string, ttl: Date | null): Promise<boolean> {
        const expiration = ttl ?? null;
        const isExpiredQuery = {
            $and: [
                {
                    $ne: ["$expiration", null],
                },
                {
                    $lte: ["$expiration", new Date()],
                },
            ],
        };
        const lockData = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                {
                    $set: {
                        key,
                        owner: {
                            $ifNull: ["$owner", lockId],
                        },
                        expiration: {
                            $ifNull: ["$expiration", expiration],
                        },
                    },
                },
                {
                    $set: {
                        owner: {
                            $cond: {
                                if: isExpiredQuery,
                                then: lockId,
                                else: "$owner",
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
            ],
            {
                upsert: true,
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (lockData === null) {
            return true;
        }
        if (lockData.owner === lockId) {
            return true;
        }
        if (lockData.expiration === null) {
            return false;
        }
        return lockData.expiration <= new Date();
    }

    async release(key: string, lockId: string): Promise<boolean> {
        const isUnexpirableQuery = {
            expiration: {
                $eq: null,
            },
        };
        const isUnexpiredQuery = {
            expiration: {
                $gt: new Date(),
            },
        };
        const lockData = await this.#collection.findOneAndDelete(
            {
                key,
                owner: lockId,
                $or: [isUnexpirableQuery, isUnexpiredQuery],
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (lockData === null) {
            return false;
        }

        const { expiration } = lockData;
        const hasNoExpiration = expiration === null;
        if (hasNoExpiration) {
            return true;
        }

        const { owner: currentOwner } = lockData;
        const isNotExpired = expiration > new Date();
        const isCurrentOwner = lockId === currentOwner;
        return isNotExpired && isCurrentOwner;
    }

    async forceRelease(key: string): Promise<boolean> {
        const lockData = await this.#collection.findOneAndDelete(
            { key },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (lockData === null) {
            return false;
        }
        if (lockData.expiration === null) {
            return true;
        }
        const isNotExpired = lockData.expiration >= new Date();
        return isNotExpired;
    }

    async refresh(key: string, lockId: string, ttl: Date): Promise<boolean> {
        const now = new Date();

        const lockData = await this.#collection.findOneAndUpdate(
            {
                key,
                owner: lockId,
                expiration: {
                    $ne: null,
                    $gt: now,
                },
            },
            {
                $set: {
                    expiration: ttl,
                },
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        return lockData !== null;
    }

    async getState(key: string): Promise<ILockAdapterState | null> {
        const lockData = await this.#collection.findOne(
            {
                key,
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
        if (lockData === null) {
            return null;
        }
        if (lockData.expiration !== null && lockData.expiration <= new Date()) {
            return null;
        }
        return {
            owner: lockData.owner,
            expiration: lockData.expiration,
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
