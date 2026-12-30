import { cacheResolverProvider } from "eridu-tech/cache";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { RedisCacheAdapter } from "eridu-tech/cache/redis-cache-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memoryCacheAdapter = new MemoryCacheAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisCacheAdapter = new RedisCacheAdapter({
    database,
    serde: new SuperJsonSerdeAdapter(),
});

redisCacheAdapter.init();

export type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memoryCacheAdapter",
    value: memoryCacheAdapter,
});

const redis = container.registerValue({
    label: "redisCacheAdapter",
    value: redisCacheAdapter,
});

export const { cacheResolver: cacheResolverToken } = container.registerProvider(
    cacheResolverProvider<Adapters>({
        adapters: {
            memory,
            redis,
        },
        defaultAdapter: "memory",
    }),
);
