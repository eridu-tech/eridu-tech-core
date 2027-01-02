import { otpVerifyLua } from "@/otp/impl/adapters/redis-otp-adapter/lua/_module.js";

import type {
    IOtpAdapter,
    IOtpAdapterState,
    OtpAdapterCreateSettings,
    OtpAdapterVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Result, Redis } from "ioredis";

/**
 * @internal
 */
type IRedisJsonOtpData = {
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
     * Custom ioredis commands registered by {@link RedisOtpAdapter} to run otp operations as Lua scripts.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Verifies the otp atomically and returns the JSON encoded state after the attempt, or `null`.
         *
         * @param key
         * @param codeHash
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_otp_verify(key: string, codeHash: string): Result<string, Context>;
    }
}

/**
 * Configuration for `RedisOtpAdapter`.
 * Requires a Redis client.
 */
export type RedisOtpAdapterSettings = {
    /**
     * The Redis client instance for otp storage.
     * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
     */
    database: Redis | Cluster;
};

/**
 * To utilize the `RedisOtpAdapter`, you must install the [`"ioredis"`](https://www.npmjs.com/package/ioredis) package.
 *
 * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
 * Call `init` once before using the adapter so the atomic verify command is
 * registered on the client.
 */
export class RedisOtpAdapter implements IOtpAdapter, IInitizable {
    static readonly #KEY_PREFIX = "otp";

    static #toOtpAdapterState(json: IRedisJsonOtpData): IOtpAdapterState {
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

    constructor(settings: RedisOtpAdapterSettings) {
        this.#database = settings.database;
    }

    #initVerifyCommand(): void {
        if (typeof this.#database.eridu_otp_verify === "function") {
            return;
        }

        this.#database.defineCommand("eridu_otp_verify", {
            numberOfKeys: 1,
            lua: otpVerifyLua,
        });
    }

    init(): void {
        this.#initVerifyCommand();
    }

    #key(recipient: string, purpose: string): string {
        return `${RedisOtpAdapter.#KEY_PREFIX}:${encodeURIComponent(recipient)}:${encodeURIComponent(purpose)}`;
    }

    async create(settings: OtpAdapterCreateSettings): Promise<IOtpAdapterState> {
        const data: IRedisJsonOtpData = {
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

        return RedisOtpAdapter.#toOtpAdapterState(data);
    }

    async verify(settings: OtpAdapterVerifySettings): Promise<IOtpAdapterState | null> {
        const json = JSON.parse(
            await this.#database.eridu_otp_verify(
                this.#key(settings.recipient, settings.purpose),
                settings.codeHash,
            ),
        ) as IRedisJsonOtpData | null;

        if (json === null) {
            return null;
        }
        return RedisOtpAdapter.#toOtpAdapterState(json);
    }
}
