import {
    BACKOFFS,
    resolveBackoffSettingsEnum,
    serializeBackoffSettingsEnum,
} from "@/backoff-policies/impl/core/_module-exports.js";
import { LIMITER_POLICIES } from "@/rate-limiter/contracts/_module-exports.js";
import {
    resolveRateLimiterPolicySettings,
    serializeRateLimiterPolicySettingsEnum,
} from "@/rate-limiter/impl/adapters/_shared/_module.js";
import { rateLimiterFactoryLua } from "@/rate-limiter/impl/adapters/redis-rate-limiter-adapter/lua/_module.js";
import { removeRedisKeysByPrefix } from "@/redis-utilities/impl/core/_module.js";
import { containsRedisClusterHashTag } from "@/utilities/impl/core/_module-exports.js";

import type { BackoffSettingsEnum } from "@/backoff-policies/impl/core/_module-exports.js";
import type {
    IRateLimiterAdapter,
    IRateLimiterAdapterState,
    RateLimiterPolicySettingsEnum,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Cluster, Redis, Result } from "ioredis";

/**
 * @internal
 */
type IRedisJsonRateLimiterState = {
    success: boolean;
    attempt: number;
    resetTime: number;
};

declare module "ioredis" {
    /**
     * ioredis command interface extended with the rate limiter commands.
     *
     * @internal
     */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RedisCommander<Context> {
        /**
         * Records an attempt for the key and returns the resulting rate limiter state.
         *
         * @returns {string} {@link IRedisJsonRateLimiterState | `IRedisJsonRateLimiterState`} or `null` as json string.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_rate_limiter_update_state(
            key: string,
            limit: number,
            backoffSettings: string,
            policySettings: string,
            currentDate: number,
        ): Result<string, Context>;

        /**
         * Reads the stored rate limiter state for the key without recording an attempt.
         *
         * @returns {string} {@link IRedisJsonRateLimiterState | `IRedisJsonRateLimiterState`} or `null` as json string.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention
        eridu_rate_limiter_get_state(
            key: string,
            backoffSettings: string,
            policySettings: string,
            currentDate: number,
        ): Result<string, Context>;
    }
}

/**
 * Configuration for `RedisRateLimiterAdapter`.
 * Requires a Redis client and handles serialization internally with JSON.stringify/JSON.parse.
 */
export type RedisRateLimiterAdapterSettings = {
    /**
     * The Redis client instance for rate-limiter state operations.
     * Both a standalone `Redis` client and an ioredis `Cluster` client are supported.
     */
    database: Redis | Cluster;

    /**
     * Wraps the key in a Redis hash tag, e.g. `lock` becomes `{lock}`, so keys
     * with the same name land in the same hash slot across clusters. Set it to
     * `false` to use the key as is, e.g. when it already contains a hash tag.
     *
     * @default true
     */
    useShardingKey?: boolean;

    /**
     * You can choose between different types of predefined backoff policies.
     * @default
     * ```ts
     * { type: BACKOFFS.EXPONENTIAL }
     * ```
     */
    backoffPolicy?: BackoffSettingsEnum;

    /**
     * You can choose between different types of predefined circuit breaker policies.
     * @default
     * ```ts
     * { type: LIMITER.FIXED_WINDOW }
     * ```
     */
    rateLimiterPolicy?: RateLimiterPolicySettingsEnum;
};

/**
 *
 *
 */
export class RedisRateLimiterAdapter implements IRateLimiterAdapter, IInitizable {
    readonly #backoff: Required<BackoffSettingsEnum>;

    readonly #policy: Required<RateLimiterPolicySettingsEnum>;

    readonly #database: Redis | Cluster;

    readonly #useShardingKey: boolean;

    constructor(settings: RedisRateLimiterAdapterSettings) {
        const {
            database,
            useShardingKey = true,
            backoffPolicy = {
                type: BACKOFFS.EXPONENTIAL,
            },
            rateLimiterPolicy = {
                type: LIMITER_POLICIES.FIXED_WINDOW,
            },
        } = settings;

        this.#database = database;
        this.#useShardingKey = useShardingKey;
        this.#backoff = resolveBackoffSettingsEnum(backoffPolicy);
        this.#policy = resolveRateLimiterPolicySettings(rateLimiterPolicy);
    }

    #shardingKey(key: string): string {
        if (this.#useShardingKey && !containsRedisClusterHashTag(key)) {
            return `{${key}}`;
        }
        return key;
    }

    #initGetStateCommand(): void {
        if (typeof this.#database.eridu_rate_limiter_get_state === "function") {
            return;
        }

        this.#database.defineCommand("eridu_rate_limiter_get_state", {
            numberOfKeys: 1,
            lua: `
            ${rateLimiterFactoryLua}

            local key = KEYS[1];
            local backoffSettings = cjson.decode(ARGV[1]);
            local policySettings = cjson.decode(ARGV[2]);
            local currentDate = tonumber(ARGV[3]);

            local rateLimiter = rateLimiterFactory(backoffSettings, policySettings, currentDate)
            local state = rateLimiter.storage.find(key)
            return cjson.encode(state)
            `,
        });
    }

    #initUpdateStateCommmand(): void {
        if (typeof this.#database.eridu_rate_limiter_update_state === "function") {
            return;
        }

        this.#database.defineCommand("eridu_rate_limiter_update_state", {
            numberOfKeys: 1,
            lua: `
            ${rateLimiterFactoryLua}

            local key = KEYS[1];
            local limit = tonumber(ARGV[1]);
            local backoffSettings = cjson.decode(ARGV[2]);
            local policySettings = cjson.decode(ARGV[3]);
            local currentDate = tonumber(ARGV[4]);

            local rateLimiter = rateLimiterFactory(backoffSettings, policySettings, currentDate)
            local track = rateLimiter.stateManager.track(currentDate)
            local updateState = rateLimiter.stateManager.updateState(limit, currentDate)
            local state = rateLimiter.storage.update({
                key = key,
                update = function(prevState)
                    local newState1 = track(prevState)
                    local newState2 = updateState(newState1)
                    return newState2
                end
            })
            return cjson.encode(state)
            `,
        });
    }

    init(): void {
        this.#initGetStateCommand();
        this.#initUpdateStateCommmand();
    }

    async getState(key: string): Promise<IRateLimiterAdapterState | null> {
        const json = await this.#database.eridu_rate_limiter_get_state(
            this.#shardingKey(key),
            JSON.stringify(serializeBackoffSettingsEnum(this.#backoff)),
            JSON.stringify(serializeRateLimiterPolicySettingsEnum(this.#policy)),
            Date.now(),
        );
        const state = JSON.parse(json) as IRedisJsonRateLimiterState | null;
        if (state === null) {
            return null;
        }
        return {
            success: state.success,
            attempt: state.attempt,
            resetTime: new Date(state.resetTime),
        };
    }

    async updateState(key: string, limit: number): Promise<IRateLimiterAdapterState> {
        const json = await this.#database.eridu_rate_limiter_update_state(
            this.#shardingKey(key),
            limit,
            JSON.stringify(serializeBackoffSettingsEnum(this.#backoff)),
            JSON.stringify(serializeRateLimiterPolicySettingsEnum(this.#policy)),
            Date.now(),
        );
        const state = JSON.parse(json) as IRedisJsonRateLimiterState;
        return {
            success: state.success,
            attempt: state.attempt,
            resetTime: new Date(state.resetTime),
        };
    }

    async reset(key: string): Promise<void> {
        await this.#database.del(this.#shardingKey(key));
    }

    async removeByPrefix(prefix: string): Promise<void> {
        await removeRedisKeysByPrefix(this.#database, prefix, this.#useShardingKey);
    }
}
