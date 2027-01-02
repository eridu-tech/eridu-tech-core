import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type {
    IOttAdapter,
    IOttAdapterState,
    OttAdapterCreateSettings,
    OttAdapterVerifySettings,
} from "@/ott/contracts/_module-exports.js";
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
 * Configuration for `MongodbOttAdapter`.
 * Requires a MongoDB `Db` instance.
 */
export type MongodbOttAdapterSettings = {
    /**
     * The MongoDB `Db` or `TransactionContext` used to store one-time passwords.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Db, ClientSession>;

    /**
     * Name of the MongoDB collection used to store one-time password records.
     * @default "ott"
     */
    collectionName?: string;

    /**
     * Additional options passed when creating or accessing the MongoDB collection.
     */
    collectionSettings?: CollectionOptions;
};

/**
 * Document shape of a one-time password record in the MongoDB collection.
 */
export type MongodbOttEntryDocument = {
    /**
     * The MongoDB document identifier.
     */
    _id: ObjectId;

    /**
     * Recipient the code was issued to.
     */
    recipient: string;

    /**
     * Purpose the code was issued for.
     */
    purpose: string;

    /**
     * The code hash.
     */
    codeHash: string;

    /**
     * Whether the code was already consumed by a successful verification.
     */
    consumed: boolean;

    /**
     * Number of failed verification attempts recorded for the code.
     */
    attempts: number;

    /**
     * Maximum number of failed verification attempts allowed for the code.
     */
    maxAttempt: number;

    /**
     * Expiration date. An index removes expired records.
     */
    expiresAt: Date;
};

/**
 * MongoDB-backed one-time password adapter that stores otts in a collection.
 *
 * To use it, install the [`"mongodb"`](https://www.npmjs.com/package/mongodb) package.
 * Call `init()` before using the adapter to create the unique recipient and purpose
 * index and the expiration TTL index. `deInit()` drops the collection.
 */
export class MongodbOttAdapter implements IOttAdapter, IAsyncInitizable, IAsyncDeinitizable {
    readonly #trxCtx: Pick<ITransactionConnection<Db, ClientSession>, "client" | "transaction">;
    readonly #collection: Collection<MongodbOttEntryDocument>;

    constructor(settings: MongodbOttAdapterSettings) {
        const { collectionName = "ott", collectionSettings, database } = settings;

        this.#trxCtx = resolveTransactionAware(database);
        this.#collection = this.#trxCtx.client.collection(collectionName, collectionSettings);
    }

    /**
     * Creates the unique recipient and purpose index and the expiration TTL index.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#collection.createIndex(
            {
                recipient: 1,
                purpose: 1,
            },
            {
                unique: true,
            },
            undefined,
        );
        await this.#collection.createIndex(
            "expiresAt",
            {
                expireAfterSeconds: 0,
            },
            undefined,
        );
    }

    /**
     * Drops the collection where one-time password records are stored and its indexes.
     * Note all stored one-time passwords will be removed.
     */
    async deInit(): Promise<void> {
        await this.#collection.drop();
    }

    async create(settings: OttAdapterCreateSettings): Promise<IOttAdapterState> {
        await this.#collection.updateOne(
            {
                recipient: settings.recipient,
                purpose: settings.purpose,
            },
            {
                $set: {
                    recipient: settings.recipient,
                    purpose: settings.purpose,
                    codeHash: settings.codeHash,
                    consumed: false,
                    attempts: 0,
                    maxAttempt: settings.maxAttempt,
                    expiresAt: settings.expiresAt,
                },
            },
            {
                upsert: true,
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        return {
            recipient: settings.recipient,
            purpose: settings.purpose,
            consumed: false,
            attempts: 0,
            maxAttempt: settings.maxAttempt,
            expiresAt: settings.expiresAt,
        };
    }

    async verify(settings: OttAdapterVerifySettings): Promise<IOttAdapterState | null> {
        const { recipient, purpose, codeHash } = settings;
        const document = await this.#collection.findOneAndUpdate(
            {
                recipient,
                purpose,
                consumed: false,
            },
            [
                {
                    $set: {
                        consumed: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$consumed", false] },
                                        { $eq: ["$codeHash", codeHash] },
                                        { $lt: ["$attempts", "$maxAttempt"] },
                                    ],
                                },
                                true,
                                "$consumed",
                            ],
                        },
                        attempts: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$consumed", false] },
                                        { $ne: ["$codeHash", codeHash] },
                                        { $lt: ["$attempts", "$maxAttempt"] },
                                    ],
                                },
                                { $add: ["$attempts", 1] },
                                "$attempts",
                            ],
                        },
                    },
                },
            ],
            {
                returnDocument: "after",
                session: this.#trxCtx.transaction ?? undefined,
            },
        );

        if (document === null) {
            return null;
        }
        return {
            recipient: document.recipient,
            purpose: document.purpose,
            consumed: document.consumed,
            attempts: document.attempts,
            maxAttempt: document.maxAttempt,
            expiresAt: document.expiresAt,
        };
    }
}
