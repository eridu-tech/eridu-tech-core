import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type {
    IOtpAdapter,
    IOtpAdapterState,
    OtpAdapterCreateSettings,
    OtpAdapterVerifySettings,
} from "@/otp/contracts/_module-exports.js";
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
export type KyselyOtpEntryTable = {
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
 * Tables used by `KyselyOtpAdapter`.
 */
export type KyselyOtpTables = {
    /**
     * The one-time password table.
     */
    otp: KyselyOtpEntryTable;
};

/**
 * Configuration for `KyselyOtpAdapter`.
 */
export type KyselyOtpAdapterSettings = {
    /**
     * The Kysely instance or `TransactionContext` used to store one-time passwords.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Kysely<KyselyOtpTables>>;

    /**
     * Maximum number of expired rows removed by one call.
     * @default 500
     */
    removeAllExpiredLimit?: number;
};

/**
 * Kysely-backed one-time password adapter that stores otps in an `otp` table.
 *
 * To use it, install the [`"kysely"`](https://www.npmjs.com/package/kysely) package
 * and configure a `Kysely` instance. The adapter has been tested with `sqlite` and
 * `postgres` databases. Call `init()` before using the adapter to create the
 * table and expiration index.
 */
export class KyselyOtpAdapter
    implements IOtpAdapter, IAsyncInitizable, IAsyncDeinitizable, IAsyncPrunable
{
    static #toOtpAdapterState(row: KyselyOtpEntryTable): IOtpAdapterState {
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
    readonly #trxCtx: Pick<ITransactionConnection<Kysely<KyselyOtpTables>>, "client" | "current">;

    constructor(settings: KyselyOtpAdapterSettings) {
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
            .createTable("otp")
            .ifNotExists()
            .addColumn("recipient", "varchar(255)", (col) => col.notNull())
            .addColumn("purpose", "varchar(255)", (col) => col.notNull())
            .addColumn("codeHash", "varchar(255)", (col) => col.notNull())
            .addColumn("consumed", "integer", (col) => col.notNull())
            .addColumn("attempts", "integer", (col) => col.notNull())
            .addColumn("maxAttempt", "integer", (col) => col.notNull())
            .addColumn("expiresAt", "bigint", (col) => col.notNull())
            .addPrimaryKeyConstraint("otp_primary_key", ["recipient", "purpose"])
            .execute();

        await this.#trxCtx.client.schema
            .createIndex("otp_expiration")
            .ifNotExists()
            .on("otp")
            .column("expiresAt")
            .execute();
    }

    /**
     * Drops the one-time password table and its index.
     * All stored one-time passwords will be removed.
     */
    async deInit(): Promise<void> {
        await this.#trxCtx.client.schema.dropIndex("otp_expiration").ifExists().execute();

        await this.#trxCtx.client.schema.dropTable("otp").ifExists().execute();
    }

    /**
     * Removes up to the configured number of expired one-time passwords.
     */
    async removeAllExpired(): Promise<void> {
        const expiredEntries = this.#trxCtx.client
            .selectFrom("otp")
            .select(["otp.recipient", "otp.purpose"])
            .where("otp.expiresAt", "<=", Date.now())
            .orderBy("otp.expiresAt", "asc")
            .limit(this.#removeAllExpiredLimit)
            .$asTuple("recipient", "purpose");

        await this.#trxCtx.client
            .deleteFrom("otp")
            .where((eb) => eb(eb.refTuple("otp.recipient", "otp.purpose"), "in", expiredEntries))
            .execute();
    }

    async create(settings: OtpAdapterCreateSettings): Promise<IOtpAdapterState> {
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
            .insertInto("otp")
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

        return KyselyOtpAdapter.#toOtpAdapterState(row);
    }

    async verify(settings: OtpAdapterVerifySettings): Promise<IOtpAdapterState | null> {
        const { recipient, purpose, codeHash } = settings;
        const row = await this.#trxCtx.current
            .updateTable("otp")
            .set({
                consumed: (eb) =>
                    eb
                        .case()
                        .when(
                            eb.and([
                                eb("otp.codeHash", "=", codeHash),
                                eb("otp.attempts", "<", eb.ref("otp.maxAttempt")),
                            ]),
                        )
                        .then(1)
                        .else(eb.ref("otp.consumed"))
                        .end(),
                attempts: (eb) =>
                    eb
                        .case()
                        .when(
                            eb.and([
                                eb("otp.codeHash", "<>", codeHash),
                                eb("otp.attempts", "<", eb.ref("otp.maxAttempt")),
                            ]),
                        )
                        .then(eb("otp.attempts", "+", 1))
                        .else(eb.ref("otp.attempts"))
                        .end(),
            })
            .where("otp.recipient", "=", recipient)
            .where("otp.purpose", "=", purpose)
            .where("otp.consumed", "=", 0)
            .returningAll()
            .executeTakeFirst();

        if (row === undefined) {
            return null;
        }
        return KyselyOtpAdapter.#toOtpAdapterState(row);
    }
}
