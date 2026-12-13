import { Cluster } from "ioredis";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { ClusterNode, ClusterOptions } from "ioredis";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

export type RedisClusterProviderSettings = ClusterOptions & {
    startupNodes: Array<ClusterNode>;
};

export function redisClusterProvider(
    settings: RedisClusterProviderSettings,
): ProviderFactory<{ redis: Cluster }> {
    const { startupNodes, ...rest } = settings;
    return defineProviderFactory((container) => {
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
    });
}
