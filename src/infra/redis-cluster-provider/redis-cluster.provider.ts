import { Cluster } from "ioredis";

import type { ClusterNode, ClusterOptions } from "ioredis";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link redisClusterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-cluster-provider"`
 * @group Implementations
 */
export type RedisClusterProviderSettings = EnhancerSetting<Cluster> &
    ClusterOptions & {
        startupNodes: Array<ClusterNode>;
    };

/**
 * The tokens exposed by {@link redisClusterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-cluster-provider"`
 * @group Implementations
 */
export type RedisClusterExports = {
    redis: Cluster;
};

/**
 * Creates a provider factory that registers a Redis cluster client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `redis` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/redis-cluster-provider"`
 * @group Implementations
 */
export function redisClusterProvider(
    settings: RedisClusterProviderSettings,
): ProviderFactory<RedisClusterExports> {
    const { startupNodes, enhance, ...rest } = settings;
    return (container) => {
        return {
            redis: container.registerValue({
                label: Cluster.name,
                enhance,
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
