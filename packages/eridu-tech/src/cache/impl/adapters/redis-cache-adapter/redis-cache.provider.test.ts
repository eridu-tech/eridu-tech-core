import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import {
    RedisCacheAdapter,
    redisCacheProvider,
} from "@/cache/impl/adapters/redis-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/_module-exports.js";

describe("function: redisCacheProvider", { tags: ["Memory", "Impl", "Cache"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Redis cache adapter", async () => {
        const client = new Redis({ lazyConnect: true });
        const serdeToken = container.registerValue({
            label: "serde",
            value: new SuperJsonSerdeAdapter(),
        });
        const databaseToken = container.registerValue({
            label: "redis",
            value: client,
        });
        const { redisCache } = container.registerProvider(
            redisCacheProvider({
                database: databaseToken,
                serde: serdeToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(redisCache);

        expect(adapter).toBeInstanceOf(RedisCacheAdapter);

        await container.deInit();
        client.disconnect();
    });
});
