import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { redisClusterProvider } from "@/infra/impl/adapters/redis-cluster-provider/_module-exports.js";
import { RedisClusterServer } from "@/test-utilities/impl/core/servers/redis-cluster-server/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const timeout = TimeSpan.fromMinutes(3);

describe("function: redisClusterProvider", { tags: ["Redis", "Implementations"] }, () => {
    const server = new RedisClusterServer();
    let container: Container;

    beforeAll(async () => {
        await server.init();
    }, timeout.toMilliseconds());

    afterAll(async () => {
        await server.deInit();
    }, timeout.toMilliseconds());

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test(
        "Should resolve a connected Redis cluster client",
        async () => {
            const { nodes, natMap } = server.getSettings();
            const { redis } = container.registerProvider(
                redisClusterProvider({
                    startupNodes: nodes,
                    natMap,
                }),
            );

            await container.init();

            const client = container.resolveOrFail(redis);
            await client.set("key", "value");

            expect(await client.get("key")).toBe("value");

            await container.deInit();
        },
        timeout.toMilliseconds(),
    );
});
