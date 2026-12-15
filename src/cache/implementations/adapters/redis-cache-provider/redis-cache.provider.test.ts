import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vitest";

import { RedisCacheAdapter } from "@/cache/implementations/adapters/redis-cache-adapter/_module-exports.js";
import { redisCacheProvider } from "@/cache/implementations/adapters/redis-cache-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";

describe(
    "function: redisCacheProvider",
    { tags: ["Memory", "Implementations", "Cache"] },
    () => {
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
                value: new SuperJsonSerde(),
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
    },
);
