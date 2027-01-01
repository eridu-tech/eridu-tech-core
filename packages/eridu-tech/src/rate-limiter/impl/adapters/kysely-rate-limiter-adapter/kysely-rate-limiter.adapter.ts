import { PostgresAdapter } from "kysely";

import {
    BACKOFFS,
    serializeBackoffSettingsEnum,
} from "@/backoff-policies/impl/core/_module-exports.js";
import { LIMITER_POLICIES } from "@/rate-limiter/contracts/_module-exports.js";
import {
    serializeFixedWindowLimiterSettings,
    serializeSlidingWindowLimiterSettings,
} from "@/rate-limiter/impl/adapters/_shared/_module.js";
import { KyselyFixedWindowLimiter } from "@/rate-limiter/impl/adapters/kysely-rate-limiter-adapter/kysely-fixed-window-limiter.js";
import { KyselySlidingWindowLimiter } from "@/rate-limiter/impl/adapters/kysely-rate-limiter-adapter/kysely-sliding-window-limiter.js";
import { resolveTransactionAware } from "@/transaction-context/impl/core/_module-exports.js";

import type {
    BackoffSettingsEnum,
    SerializedBackoffSettingsEnum,
} from "@/backoff-policies/impl/core/_module-exports.js";
import type {
    IRateLimiterAdapter,
    IRateLimiterAdapterState,
    RateLimiterPolicySettingsEnum,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { KyselyRateLimiterTables } from "@/rate-limiter/impl/adapters/kysely-rate-limiter-adapter/kysely-rate-limiter-tables.js";
import type {
    ITransactionContext,
    TransactionAware,
} from "@/transaction-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
    IAsyncPrunable,
} from "@/utilities/contracts/_module-exports.js";
import type { Kysely } from "kysely";

/**
 * Configuration for `KyselyRateLimiterAdapter`.
 * Requires a Kysely `Kysely` instance or a `TransactionContext`.
 */
export type KyselyRateLimiterAdapterSettings = {
    /**
     * The Kysely instance or `TransactionContext` used to store rate-limiter state.
     *
     * Pass a `TransactionContext` instance to make the adapter transaction aware. Adapters given the same instance share the same transaction.
     */
    database: TransactionAware<Kysely<KyselyRateLimiterTables>>;

    /**
     * You can choose between different types of predefined backoff policies.
     * @default
     * ```ts
     * { type: BACKOFFS.EXPONENTIAL }
     * ```
     */
    backoffPolicy?: BackoffSettingsEnum;

    /**
     * You can choose between different types of predefined rate limiter policies.
     * @default
     * ```ts
     * { type: LIMITER_POLICIES.FIXED_WINDOW }
     * ```
     */
    rateLimiterPolicy?: RateLimiterPolicySettingsEnum;

    /**
     * Maximum number of expired rows removed by one call.
     * @default 500
     */
    removeAllExpiredLimit?: number;
};

/**
 * To utilize the `KyselyRateLimiterAdapter`, you must install the [`"kysely"`](https://www.npmjs.com/package/kysely) package and configure a `Kysely` class instance.
 *
 * Call `init` once before using the adapter, and `deInit` to remove the table and its index.
 * The adapter have been tested with `sqlite` and `postgres` databases.
 */
export class KyselyRateLimiterAdapter
    implements IRateLimiterAdapter, IAsyncInitizable, IAsyncDeinitizable, IAsyncPrunable
{
    readonly #adapter: IRateLimiterAdapter;
    readonly #removeAllExpiredLimit: number;
    readonly #trxCtx: Pick<
        ITransactionContext<Kysely<KyselyRateLimiterTables>>,
        "client" | "current"
    >;
    readonly #isPostgres: boolean;

    constructor(settings: KyselyRateLimiterAdapterSettings) {
        const {
            database,
            backoffPolicy = { type: BACKOFFS.EXPONENTIAL },
            rateLimiterPolicy = { type: LIMITER_POLICIES.FIXED_WINDOW },
            removeAllExpiredLimit = 500,
        } = settings;
        this.#trxCtx = resolveTransactionAware(database);
        this.#removeAllExpiredLimit = removeAllExpiredLimit;
        this.#isPostgres = this.#trxCtx.client.getExecutor().adapter instanceof PostgresAdapter;
        this.#adapter = this.#selectLimiter(
            rateLimiterPolicy,
            serializeBackoffSettingsEnum(backoffPolicy),
        );
    }
    /**
     * Removes up to the configured number of expired rate limiter entries.
     */
    async removeAllExpired(): Promise<void> {
        const expiredEntries = this.#trxCtx.current
            .selectFrom("rateLimiter")
            .select("rateLimiter.key")
            .where("rateLimiter.expiration", "<=", Date.now())
            .orderBy("rateLimiter.expiration", "asc")
            .limit(this.#removeAllExpiredLimit);

        await this.#trxCtx.current
            .deleteFrom("rateLimiter")
            .where("rateLimiter.key", "in", expiredEntries)
            .execute();
    }

    #selectLimiter(
        rateLimiterPolicy: RateLimiterPolicySettingsEnum,
        backoffPolicy: Required<SerializedBackoffSettingsEnum>,
    ): IRateLimiterAdapter {
        if (rateLimiterPolicy.type === LIMITER_POLICIES.FIXED_WINDOW) {
            return new KyselyFixedWindowLimiter(
                serializeFixedWindowLimiterSettings(rateLimiterPolicy),
                backoffPolicy,
                this.#trxCtx,
                this.#isPostgres,
            );
        }
        return new KyselySlidingWindowLimiter(
            serializeSlidingWindowLimiterSettings(rateLimiterPolicy),
            backoffPolicy,
            this.#trxCtx,
            this.#isPostgres,
        );
    }

    /**
     * Creates the rate limiter table and its expiration index.
     * Note the `init` method needs to be called once before using the adapter.
     */
    async init(): Promise<void> {
        await this.#trxCtx.client.schema
            .createTable("rateLimiter")
            .ifNotExists()
            .addColumn("key", "varchar(255)", (col) => col.primaryKey().notNull())
            .addColumn("data", this.#isPostgres ? "jsonb" : "json", (col) => col.notNull())
            .addColumn("expiration", "bigint")
            .execute();

        await this.#trxCtx.client.schema
            .createIndex("rateLimiter_expiration")
            .ifNotExists()
            .on("rateLimiter")
            .column("expiration")
            .execute();
    }

    /**
     * Removes the rate limiter table and its index.
     * Note all rate-limiter data will be removed.
     */
    async deInit(): Promise<void> {
        await this.#trxCtx.client.schema.dropIndex("rateLimiter_expiration").ifExists().execute();

        await this.#trxCtx.client.schema.dropTable("rateLimiter").ifExists().execute();
    }

    /**
     * Returns the stored state for `key`, or `null` when no unexpired row exists.
     */
    getState(key: string): Promise<IRateLimiterAdapterState | null> {
        return this.#adapter.getState(key);
    }

    /**
     * Records an attempt for `key` and returns the resulting state.
     *
     * The attempt is blocked once `limit` attempts have been reached within the
     * configured window; blocked attempts are retried according to the backoff policy.
     */
    updateState(key: string, limit: number): Promise<IRateLimiterAdapterState> {
        return this.#adapter.updateState(key, limit);
    }

    /**
     * Removes the stored state for `key`.
     */
    reset(key: string): Promise<void> {
        return this.#adapter.reset(key);
    }

    removeByPrefix(prefix: string): Promise<void> {
        return this.#adapter.removeByPrefix(prefix);
    }
}
