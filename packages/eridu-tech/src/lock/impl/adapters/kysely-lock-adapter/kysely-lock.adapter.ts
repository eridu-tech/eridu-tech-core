import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type { ILockAdapter, ILockAdapterState } from "@/lock/contracts/_module-exports.js";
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
 * Row shape of the Kysely table that stores lock entries.
 */
export type KyselyLockEntryTable = {
    /**
     * The lock key. It is the primary key of the lock table.
     */
    key: string;
    /**
     * The identifier of the lock holder.
     */
    owner: string;
    // Some sql database drivers (e.g. postgres) return bigint columns as strings or bigints.
    /**
     * Expiration timestamp in milliseconds since the Unix epoch. `null` means the lock never expires.
     */
    expiration: number | bigint | string | null;
};

/**
 * Table names used by {@link KyselyLockAdapter}.
 */
export type KyselyLockTables = {
    /**
     * The table that stores lock entries.
     */
    lock: KyselyLockEntryTable;
};

/**
 * Configuration for `KyselyLockAdapter`.
 * Requires a Kysely database instance with the lock schema applied.
 */
export type KyselyLockAdapterSettings = {
    /**
     * The Kysely instance or `TransactionContext` used to store lock state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Kysely<KyselyLockTables>>;

    /**
     * Maximum number of expired rows removed by one call.
     * @default 500
     */
    removeAllExpiredLimit?: number;
};

/**
 * To utilize the `KyselyLockAdapter`, you must install the [`"kysely"`](https://www.npmjs.com/package/kysely) package and configure a `Kysely` class instance.
 *
 * Note in order to use `KyselyLockAdapter` correctly, ensure you use a single, consistent database across all server instances.
 * The adapter have been tested with `sqlite` and `postgres` databases.
 */
export class KyselyLockAdapter
    implements ILockAdapter, IAsyncDeinitizable, IAsyncInitizable, IAsyncPrunable
{
    readonly #removeAllExpiredLimit: number;
    readonly #trxCtx: Pick<ITransactionConnection<Kysely<KyselyLockTables>>, "client" | "current">;

    constructor(settings: KyselyLockAdapterSettings) {
        const { database, removeAllExpiredLimit = 500 } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#removeAllExpiredLimit = removeAllExpiredLimit;
    }

    /**
     * Removes all related lock tables and their rows.
     * Note all lock data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#trxCtx.client.schema.dropIndex("lock_expiration").ifExists().execute();

        await this.#trxCtx.client.schema.dropTable("lock").ifExists().execute();
    }

    /**
     * Creates all related tables and indexes.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#trxCtx.client.schema
            .createTable("lock")
            .ifNotExists()
            .addColumn("key", "varchar(255)", (col) => col.primaryKey().notNull())
            .addColumn("owner", "varchar(255)", (col) => col.notNull())
            .addColumn("expiration", "bigint")
            .execute();

        await this.#trxCtx.client.schema
            .createIndex("lock_expiration")
            .ifNotExists()
            .on("lock")
            .column("expiration")
            .execute();
    }

    /**
     * Removes up to the configured number of expired lock rows.
     */
    async removeAllExpired(): Promise<void> {
        const expiredEntries = this.#trxCtx.client
            .selectFrom("lock")
            .select("lock.key")
            .where("lock.expiration", "<=", Date.now())
            .orderBy("lock.expiration", "asc")
            .limit(this.#removeAllExpiredLimit);

        await this.#trxCtx.client
            .deleteFrom("lock")
            .where("lock.key", "in", expiredEntries)
            .execute();
    }

    async acquire(key: string, lockId: string, ttl: Date | null): Promise<boolean> {
        const now = Date.now();
        const expiration = ttl?.getTime() ?? null;

        const lock = await this.#trxCtx.current
            .insertInto("lock")
            .values({
                key,
                owner: lockId,
                expiration,
            })
            .onConflict((oc) =>
                oc
                    .column("key")
                    .doUpdateSet({
                        owner: lockId,
                        expiration: (eb) =>
                            eb
                                .case()
                                .when(
                                    eb.and([
                                        eb("lock.expiration", "is not", null),
                                        eb("lock.expiration", "<=", now),
                                    ]),
                                )
                                .then(expiration)
                                .else(eb.ref("lock.expiration"))
                                .end(),
                    })
                    .where((eb) =>
                        eb.or([
                            eb("lock.owner", "=", lockId),
                            eb.and([
                                eb("lock.expiration", "is not", null),
                                eb("lock.expiration", "<=", now),
                            ]),
                        ]),
                    ),
            )
            .returning("lock.key")
            .executeTakeFirst();

        return lock !== undefined;
    }

    async release(key: string, lockId: string): Promise<boolean> {
        const lock = await this.#trxCtx.current
            .deleteFrom("lock")
            .where("lock.key", "=", key)
            .where("lock.owner", "=", lockId)
            .where((eb) =>
                eb.or([eb("lock.expiration", "is", null), eb("lock.expiration", ">", Date.now())]),
            )
            .returning("lock.key")
            .executeTakeFirst();

        return lock !== undefined;
    }

    async forceRelease(key: string): Promise<boolean> {
        const lock = await this.#trxCtx.current
            .deleteFrom("lock")
            .where("lock.key", "=", key)
            .returning("lock.expiration")
            .executeTakeFirst();

        if (lock === undefined) {
            return false;
        }
        if (lock.expiration === null) {
            return true;
        }
        return Number(lock.expiration) >= Date.now();
    }

    async refresh(key: string, lockId: string, ttl: Date): Promise<boolean> {
        const lock = await this.#trxCtx.current
            .updateTable("lock")
            .set({
                expiration: ttl.getTime(),
            })
            .where("lock.key", "=", key)
            .where("lock.owner", "=", lockId)
            .where((eb) =>
                eb.and([
                    eb("lock.expiration", "is not", null),
                    eb("lock.expiration", ">", Date.now()),
                ]),
            )
            .returning("lock.key")
            .executeTakeFirst();

        return lock !== undefined;
    }

    async getState(key: string): Promise<ILockAdapterState | null> {
        const lock = await this.#trxCtx.current
            .selectFrom("lock")
            .where("lock.key", "=", key)
            .select(["lock.owner", "lock.expiration"])
            .executeTakeFirst();

        if (lock === undefined) {
            return null;
        }
        if (lock.expiration !== null && Number(lock.expiration) <= Date.now()) {
            return null;
        }
        return {
            owner: lock.owner,
            expiration: lock.expiration === null ? null : new Date(Number(lock.expiration)),
        };
    }

    async removeByPrefix(prefix: string): Promise<void> {
        if (prefix === "") {
            await this.#trxCtx.current.deleteFrom("lock").execute();
            return;
        }
        await this.#trxCtx.current
            .deleteFrom("lock")
            .where("lock.key", "like", `${prefix}%`)
            .execute();
    }
}
