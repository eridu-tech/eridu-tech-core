import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { redisClusterProvider } from "@/infra/redis-cluster-provider/_module-exports.js";
import { RedisClusterServer } from "@/test-utilities/servers/redis-cluster-server/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(3);

describe(
    "function: redisClusterProvider",
    { tags: ["Redis", "Implementations"] },
    () => {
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
    },
);
