/**
 * @module Cache
 */

import escapeStringRegexp from "escape-string-regexp";

import { MongodbCacheAdapterSerde } from "@/cache-new/implementations/adapters/mongodb-cache-adapter/mongodb-cache-adapter-serde.js";
import { resolveTransactionAware } from "@/transaction-context/implementations/derivables/_module-exports.js";

import type {
    ObjectId,
    Collection,
    CollectionOptions,
    Db,
    ClientSession,
} from "mongodb";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
} from "@/utilities/_module-exports.js";

/**
 * Configuration for `MongodbCacheAdapter`.
 * Requires a MongoDB `Db` instance and a serde for serialising cache values to strings.
 *
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Adapters
 */
export type MongodbCacheAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to store cache entries.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;

    /**
     * Serde instance for serializing and deserializing cache values to and from strings.
     */
    serde: ISerde<string>;

    /**
     * Name of the MongoDB collection used to store cache entries.
     * @default "cache"
     */
    collectionName?: string;

    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;
};

/**
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Adapters
 */
export type MongodbCacheEntryDocument = {
    _id: ObjectId;
    key: string;
    value: number | string;
    expiration: Date | null;
};

/**
 * To utilize the `MongodbCacheAdapter`, you must install the [`"mongodb"`](https://www.npmjs.com/package/mongodb) package and supply a {@link ISerde | `ISerde`}, with an adapter like {@link SuperJsonSerde | `SuperJsonSerde`}.
 *
 * IMPORT_PATH: `"eridu-tech/cache/mongodb-cache-adapter"`
 * @group Adapters
 */
export class MongodbCacheAdapter<TType = unknown>
    implements ICacheAdapter<TType>, IAsyncInitizable, IAsyncDeinitizable
{
    readonly #trxCtx: Pick<
        ITransactionConnection<Db, ClientSession>,
        "client" | "transaction"
    >;
    readonly #serde: ISerde<string | number>;
    readonly #collection: Collection<MongodbCacheEntryDocument>;

    constructor(settings: MongodbCacheAdapterSettings) {
        const {
            collectionName = "cache",
            collectionSettings,
            database,
            serde,
        } = settings;

        this.#trxCtx = resolveTransactionAware(database);

        this.#collection = this.#trxCtx.client.collection(
            collectionName,
            collectionSettings,
        );
        this.#serde = new MongodbCacheAdapterSerde(serde);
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
        );
        await this.#collection.createIndex("expiration", {
            expireAfterSeconds: 0,
        });
    }

    /**
     * Removes the collection where the cache values are stored and all it's related indexes.
     * Note all cache data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#collection.drop();
    }

    async get(key: string): Promise<TType | null> {
        const document = await this.#collection.findOne(
            {
                key,
            },
            {
                projection: {
                    _id: 0,
                    expiration: 1,
                    value: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (document === null) {
            return null;
        }
        if (
            document.expiration !== null &&
            document.expiration.getTime() <= Date.now()
        ) {
            return null;
        }
        return this.#serde.deserialize(document.value);
    }

    async getAndRemove(key: string): Promise<TType | null> {
        const document = await this.#collection.findOneAndDelete(
            {
                key,
            },
            {
                projection: {
                    _id: 0,
                    expiration: 1,
                    value: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (document === null) {
            return null;
        }
        if (
            document.expiration !== null &&
            document.expiration.getTime() <= Date.now()
        ) {
            return null;
        }
        return this.#serde.deserialize(document.value);
    }

    async getOrPut(
        key: string,
        valueToAdd: TType,
        ttl: Date | null,
    ): Promise<TType> {
        const serializedValue = this.#serde.serialize(valueToAdd);
        const now = new Date();
        const isExpiredQuery = {
            $and: [
                { $ne: ["$expiration", null] },
                { $lte: ["$expiration", now] },
            ],
        };

        const document = await this.#collection.findOneAndUpdate(
            {
                key,
            },
            [
                {
                    $set: {
                        value: {
                            $cond: {
                                if: isExpiredQuery,
                                then: serializedValue,
                                else: { $ifNull: ["$value", serializedValue] },
                            },
                        },
                        expiration: {
                            $cond: {
                                if: isExpiredQuery,
                                then: ttl ?? null,
                                else: { $ifNull: ["$expiration", ttl ?? null] },
                            },
                        },
                    },
                },
            ],
            {
                upsert: true,
                projection: {
                    _id: 0,
                    expiration: 1,
                    value: 1,
                },
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (document === null) {
            return valueToAdd;
        }
        if (
            document.expiration !== null &&
            document.expiration.getTime() <= now.getTime()
        ) {
            return valueToAdd;
        }
        return this.#serde.deserialize(document.value);
    }

    async put(key: string, value: TType, ttl: Date | null): Promise<void> {
        await this.#collection.updateOne(
            {
                key,
            },
            {
                $set: {
                    value: this.#serde.serialize(value),
                    expiration: ttl ?? null,
                },
            },
            {
                upsert: true,
                session: this.#trxCtx.transaction ?? undefined,
            },
        );
    }

    async removeMany(keys: Array<string>): Promise<void> {
        if (keys.length === 0) {
            return;
        }
        await this.#collection.deleteMany(
            {
                key: {
                    $in: keys,
                },
            },
            {
                session: this.#trxCtx.transaction ?? undefined,
            },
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
