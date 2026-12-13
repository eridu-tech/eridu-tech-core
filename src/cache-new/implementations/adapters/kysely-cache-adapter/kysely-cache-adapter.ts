/**
 * @module Cache
 */

import { resolveTransactionAware } from "@/transaction-context/implementations/derivables/_module-exports.js";

import type { Kysely } from "kysely";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type {
    ITransactionConnection,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
    IAsyncPrunable,
} from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Adapters
 */
export type KyselyCacheEntryTable = {
    key: string;
    value: string;
    // In ms since unix epoch
    expiration: number | string | null;
};

/**
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Adapters
 */
export type KyselyCacheTables = {
    cache: KyselyCacheEntryTable;
};

/**
 * Configuration for `KyselyCacheAdapter`.
 * Requires a Kysely database instance and a serde for serialising cache values to strings.
 *
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Adapters
 */
export type KyselyCacheAdapterSettings = {
    /**
     * The Kysely instance or `TransactionContext` used to store lock state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Kysely<KyselyCacheTables>>;

    /**
     * Serde instance for serializing and deserializing cache values to and from strings.
     */
    serde: ISerde<string>;
};

/**
 * To utilize the `KyselyCacheAdapter`, you must install the [`"kysely"`](https://www.npmjs.com/package/kysely) package and configure a `Kysely` class instance.
 * The adapter have been tested with `sqlite` and `postgres` databases.
 *
 * IMPORT_PATH: `"eridu-tech/cache/kysely-cache-adapter"`
 * @group Adapters
 */
export class KyselyCacheAdapter<TType = unknown>
    implements
        ICacheAdapter<TType>,
        IAsyncInitizable,
        IAsyncDeinitizable,
        IAsyncPrunable
{
    readonly #serde: ISerde<string>;
    readonly #trxCtx: Pick<
        ITransactionConnection<Kysely<KyselyCacheTables>>,
        "client" | "current"
    >;

    constructor(settings: KyselyCacheAdapterSettings) {
        const { database, serde } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#serde = serde;
    }

    /**
     * Removes all expired cache entries.
     */
    async removeAllExpired(): Promise<void> {
        await this.#trxCtx.client
            .deleteFrom("cache")
            .where("cache.expiration", "<=", Date.now())
            .execute();
    }

    /**
     * Removes the cache table and its rows.
     * Note all cache data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#trxCtx.client.schema
            .dropIndex("cache_expiration")
            .ifExists()
            .execute();

        await this.#trxCtx.client.schema
            .dropTable("cache")
            .ifExists()
            .execute();
    }

    /**
     * Creates the cache table and its index.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#trxCtx.client.schema
            .createTable("cache")
            .ifNotExists()
            .addColumn("key", "varchar(255)", (col) => col.primaryKey())
            .addColumn("value", "varchar(255)", (col) => col.notNull())
            .addColumn("expiration", "bigint")
            .execute();

        await this.#trxCtx.client.schema
            .createIndex("cache_expiration")
            .ifNotExists()
            .on("cache")
            .columns(["expiration"])
            .execute();
    }

    async get(key: string): Promise<TType | null> {
        const row = await this.#trxCtx.current
            .selectFrom("cache")
            .where("cache.key", "=", key)
            .select(["cache.value", "cache.expiration"])
            .executeTakeFirst();

        if (row === undefined) {
            return null;
        }
        if (row.expiration !== null && Number(row.expiration) <= Date.now()) {
            return null;
        }
        return this.#serde.deserialize(row.value);
    }

    async getAndRemove(key: string): Promise<TType | null> {
        const row = await this.#trxCtx.current
            .deleteFrom("cache")
            .where("cache.key", "=", key)
            .returning(["cache.value", "cache.expiration"])
            .executeTakeFirst();

        if (row === undefined) {
            return null;
        }
        if (row.expiration !== null && Number(row.expiration) <= Date.now()) {
            return null;
        }
        return this.#serde.deserialize(row.value);
    }

    async getOrPut(
        key: string,
        valueToAdd: TType,
        ttl: Date | null,
    ): Promise<TType> {
        const serializedValue = this.#serde.serialize(valueToAdd);
        const expiration = ttl?.getTime() ?? null;
        const now = Date.now();

        const row = await this.#trxCtx.current
            .insertInto("cache")
            .values({
                key,
                value: serializedValue,
                expiration,
            })
            .onConflict((oc) =>
                oc.column("key").doUpdateSet((eb) => {
                    const isExpired = eb.and([
                        eb("cache.expiration", "is not", null),
                        eb("cache.expiration", "<=", now),
                    ]);
                    return {
                        value: eb
                            .case()
                            .when(isExpired)
                            .then(serializedValue)
                            .else(eb.ref("cache.value"))
                            .end(),
                        expiration: eb
                            .case()
                            .when(isExpired)
                            .then(expiration)
                            .else(eb.ref("cache.expiration"))
                            .end(),
                    };
                }),
            )
            .returning(["cache.value"])
            .executeTakeFirst();

        if (row === undefined) {
            return valueToAdd;
        }
        return this.#serde.deserialize(row.value);
    }

    async put(key: string, value: TType, ttl: Date | null): Promise<void> {
        const serializedValue = this.#serde.serialize(value);
        const expiration = ttl?.getTime() ?? null;

        await this.#trxCtx.current
            .insertInto("cache")
            .values({
                key,
                value: serializedValue,
                expiration,
            })
            .onConflict((oc) =>
                oc.column("key").doUpdateSet({
                    value: serializedValue,
                    expiration,
                }),
            )
            .execute();
    }

    async removeMany(keys: Array<string>): Promise<void> {
        if (keys.length === 0) {
            return;
        }
        await this.#trxCtx.current
            .deleteFrom("cache")
            .where("cache.key", "in", keys)
            .execute();
    }

    async removeByPrefix(prefix: string): Promise<void> {
        if (prefix === "") {
            await this.#trxCtx.current.deleteFrom("cache").execute();
            return;
        }
        await this.#trxCtx.current
            .deleteFrom("cache")
            .where("cache.key", "like", `${prefix}%`)
            .execute();
    }
}
