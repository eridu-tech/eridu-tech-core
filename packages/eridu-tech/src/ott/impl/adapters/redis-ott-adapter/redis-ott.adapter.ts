import { ottVerifyLua } from "@/ott/impl/adapters/redis-ott-adapter/lua/_module.js";

import type {
    IOttAdapter,
    IOttAdapterState,
    OttAdapterCreateSettings,
    OttAdapterVerifySettings,
} from "@/ott/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Result, Redis } from "ioredis";

/**
 * @internal
 */
type IRedisJsonOttData = {
    recipient: string;
    purpose: string;
    codeHash: string;
    consumed: boolean;
    attempts: number;
    maxAttempt: number;

    /**
     * As unix timestamp in milliseconds.
     */
    expiresAt: number;
};

declare module "ioredis" {
    /**
     * Custom ioredis commands registered by {@link RedisOttAdapter} to run ott operations as Lua scripts.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Verifies the ott atomically and returns the JSON encoded state after the attempt, or `null`.
         *
         * @param key
         * @param codeHash
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_ott_verify(key: string, codeHash: string): Result<string, Context>;
    }
}

/**
 * Configuration for `RedisOttAdapter`.
 * Requires a Redis client.
 */
export type RedisOttAdapterSettings = {
    /**
     * The Redis client instance for ott storage.
     * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
     */
    database: Redis | Cluster;
};

/**
 * To utilize the `RedisOttAdapter`, you must install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package.
 *
 * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
 * Call `init` once before using the adapter so the atomic verify command is
 * registered on the client.
 */
export class RedisOttAdapter implements IOttAdapter, IInitizable {
    static readonly #KEY_PREFIX = "ott";

    static #toOttAdapterState(json: IRedisJsonOttData): IOttAdapterState {
        return {
            recipient: json.recipient,
            purpose: json.purpose,
            consumed: json.consumed,
            attempts: json.attempts,
            maxAttempt: json.maxAttempt,
            expiresAt: new Date(json.expiresAt),
        };
    }

    readonly #database: Redis | Cluster;

    constructor(settings: RedisOttAdapterSettings) {
        this.#database = settings.database;
    }

    #initVerifyCommand(): void {
        if (typeof this.#database.eridu_ott_verify === "function") {
            return;
        }

        this.#database.defineCommand("eridu_ott_verify", {
            numberOfKeys: 1,
            lua: ottVerifyLua,
        });
    }

    init(): void {
        this.#initVerifyCommand();
    }

    #key(recipient: string, purpose: string): string {
        return `${RedisOttAdapter.#KEY_PREFIX}:${encodeURIComponent(recipient)}:${encodeURIComponent(purpose)}`;
    }

    async create(settings: OttAdapterCreateSettings): Promise<IOttAdapterState> {
        const data: IRedisJsonOttData = {
            recipient: settings.recipient,
            purpose: settings.purpose,
            codeHash: settings.codeHash,
            consumed: false,
            attempts: 0,
            maxAttempt: settings.maxAttempt,
            expiresAt: settings.expiresAt.getTime(),
        };

        await this.#database.set(
            this.#key(settings.recipient, settings.purpose),
            JSON.stringify(data),
        );

        return RedisOttAdapter.#toOttAdapterState(data);
    }

    async verify(settings: OttAdapterVerifySettings): Promise<IOttAdapterState | null> {
        const json = JSON.parse(
            await this.#database.eridu_ott_verify(
                this.#key(settings.recipient, settings.purpose),
                settings.codeHash,
            ),
        ) as IRedisJsonOttData | null;

        if (json === null) {
            return null;
        }
        return RedisOttAdapter.#toOttAdapterState(json);
    }
}
