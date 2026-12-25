import { Cluster } from "ioredis";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ClusterNode, ClusterOptions } from "ioredis";

/**
 * Settings for {@link redisClusterProvider}.
 */
export type RedisClusterProviderSettings = ClusterOptions & {
    /**
     * Cluster nodes used to discover the Redis cluster.
     */
    startupNodes: Array<ClusterNode>;
};

/**
 * The tokens exposed by {@link redisClusterProvider}.
 */
export type RedisClusterExports = {
    /**
     * Redis cluster client created with lazy connect enabled.
     *
     * The client connects after container initialization and quits before deinitialization.
     */
    redis: Cluster;
};

/**
 * Creates a provider factory that registers a Redis cluster client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redis` token.
 */
export function redisClusterProvider(
    settings: RedisClusterProviderSettings,
): ProviderFactory<RedisClusterExports> {
    const { startupNodes, ...rest } = settings;
    return (container) => {
        return {
            redis: container.registerValue({
                label: Cluster.name,
                value: new Cluster(startupNodes, {
                    ...rest,
                    lazyConnect: true,
                }),
                onAfterInit: async (redis) => {
                    await redis.connect();
                },
                onBeforeDeInit: async (redis) => {
                    await redis.quit();
                },
            }),
        };
    };
}
