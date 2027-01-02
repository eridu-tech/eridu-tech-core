import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    RedisOttAdapter,
    redisOttProvider,
} from "@/ott/impl/adapters/redis-ott-adapter/_module-exports.js";

describe("function: redisOttProvider", { tags: ["Memory", "Impl", "Ott"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Redis ott adapter", async () => {
        const client = new Redis({ lazyConnect: true });
        const databaseToken = container.registerValue({
            label: "redis",
            value: client,
        });
        const { redisOtt } = container.registerProvider(
            redisOttProvider({
                database: databaseToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(redisOtt);

        expect(adapter).toBeInstanceOf(RedisOttAdapter);

        await container.deInit();
        client.disconnect();
    });
});
