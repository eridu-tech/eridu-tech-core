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
    IAsyncPrunable,
} from "@/utilities/contracts/_module-exports.js";
import type { Kysely } from "kysely";

/**
 * Row shape of the Kysely one-time password table.
 */
export type KyselyOttEntryTable = {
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
     * Whether the code was already consumed. Stored as `1` when consumed and
     * `0` otherwise.
     */
    consumed: number;

    /**
     * Number of failed verification attempts recorded for the code.
     */
    attempts: number;

    /**
     * Maximum number of failed verification attempts allowed for the code.
     */
    maxAttempt: number;

    /**
     * Expiration time in milliseconds since the Unix epoch.
     */
    expiresAt: number | string;
};

/**
 * Tables used by `KyselyOttAdapter`.
 */
export type KyselyOttTables = {
    /**
     * The one-time password table.
     */
    ott: KyselyOttEntryTable;
};

/**
 * Configuration for `KyselyOttAdapter`.
 */
export type KyselyOttAdapterSettings = {
    /**
     * The Kysely instance or `TransactionContext` used to store one-time passwords.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Kysely<KyselyOttTables>>;

    /**
     * Maximum number of expired rows removed by one call.
     * @default 500
     */
    removeAllExpiredLimit?: number;
};

/**
 * Kysely-backed one-time password adapter that stores otts in an `ott` table.
 *
 * To use it, install the [`"kysely"`](https://www.npmjs.com/package/kysely) package
 * and configure a `Kysely` instance. The adapter has been tested with `sqlite` and
 * `postgres` databases. Call `init()` before using the adapter to create the
 * table and expiration index.
 */
export class KyselyOttAdapter
    implements IOttAdapter, IAsyncInitizable, IAsyncDeinitizable, IAsyncPrunable
{
    static #toOttAdapterState(row: KyselyOttEntryTable): IOttAdapterState {
        return {
            recipient: row.recipient,
            purpose: row.purpose,
            consumed: row.consumed === 1,
            attempts: row.attempts,
            maxAttempt: row.maxAttempt,
            expiresAt: new Date(Number(row.expiresAt)),
        };
    }

    readonly #removeAllExpiredLimit: number;
    readonly #trxCtx: Pick<ITransactionConnection<Kysely<KyselyOttTables>>, "client" | "current">;

    constructor(settings: KyselyOttAdapterSettings) {
        const { database, removeAllExpiredLimit = 500 } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#removeAllExpiredLimit = removeAllExpiredLimit;
    }

    /**
     * Creates the one-time password table and its index.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#trxCtx.client.schema
            .createTable("ott")
            .ifNotExists()
            .addColumn("recipient", "varchar(255)", (col) => col.notNull())
            .addColumn("purpose", "varchar(255)", (col) => col.notNull())
            .addColumn("codeHash", "varchar(255)", (col) => col.notNull())
            .addColumn("consumed", "integer", (col) => col.notNull())
            .addColumn("attempts", "integer", (col) => col.notNull())
            .addColumn("maxAttempt", "integer", (col) => col.notNull())
            .addColumn("expiresAt", "bigint", (col) => col.notNull())
            .addPrimaryKeyConstraint("ott_primary_key", ["recipient", "purpose"])
            .execute();

        await this.#trxCtx.client.schema
            .createIndex("ott_expiration")
            .ifNotExists()
            .on("ott")
            .column("expiresAt")
            .execute();
    }

    /**
     * Drops the one-time password table and its index.
     * All stored one-time passwords will be removed.
     */
    async deInit(): Promise<void> {
        await this.#trxCtx.client.schema.dropIndex("ott_expiration").ifExists().execute();

        await this.#trxCtx.client.schema.dropTable("ott").ifExists().execute();
    }

    /**
     * Removes up to the configured number of expired one-time passwords.
     */
    async removeAllExpired(): Promise<void> {
        const expiredEntries = this.#trxCtx.client
            .selectFrom("ott")
            .select(["ott.recipient", "ott.purpose"])
            .where("ott.expiresAt", "<=", Date.now())
            .orderBy("ott.expiresAt", "asc")
            .limit(this.#removeAllExpiredLimit)
            .$asTuple("recipient", "purpose");

        await this.#trxCtx.client
            .deleteFrom("ott")
            .where((eb) => eb(eb.refTuple("ott.recipient", "ott.purpose"), "in", expiredEntries))
            .execute();
    }

    async create(settings: OttAdapterCreateSettings): Promise<IOttAdapterState> {
        const values = {
            recipient: settings.recipient,
            purpose: settings.purpose,
            codeHash: settings.codeHash,
            consumed: 0,
            attempts: 0,
            maxAttempt: settings.maxAttempt,
            expiresAt: settings.expiresAt.getTime(),
        };

        const row = await this.#trxCtx.current
            .insertInto("ott")
            .values(values)
            .onConflict((oc) =>
                oc.columns(["recipient", "purpose"]).doUpdateSet({
                    codeHash: values.codeHash,
                    consumed: values.consumed,
                    attempts: values.attempts,
                    maxAttempt: values.maxAttempt,
                    expiresAt: values.expiresAt,
                }),
            )
            .returningAll()
            .executeTakeFirstOrThrow();

        return KyselyOttAdapter.#toOttAdapterState(row);
    }

    async verify(settings: OttAdapterVerifySettings): Promise<IOttAdapterState | null> {
        const { recipient, purpose, codeHash } = settings;
        const row = await this.#trxCtx.current
            .updateTable("ott")
            .set({
                consumed: (eb) =>
                    eb
                        .case()
                        .when(
                            eb.and([
                                eb("ott.codeHash", "=", codeHash),
                                eb("ott.attempts", "<", eb.ref("ott.maxAttempt")),
                            ]),
                        )
                        .then(1)
                        .else(eb.ref("ott.consumed"))
                        .end(),
                attempts: (eb) =>
                    eb
                        .case()
                        .when(
                            eb.and([
                                eb("ott.codeHash", "<>", codeHash),
                                eb("ott.attempts", "<", eb.ref("ott.maxAttempt")),
                            ]),
                        )
                        .then(eb("ott.attempts", "+", 1))
                        .else(eb.ref("ott.attempts"))
                        .end(),
            })
            .where("ott.recipient", "=", recipient)
            .where("ott.purpose", "=", purpose)
            .where("ott.consumed", "=", 0)
            .returningAll()
            .executeTakeFirst();

        if (row === undefined) {
            return null;
        }
        return KyselyOttAdapter.#toOttAdapterState(row);
    }
}
