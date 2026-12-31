import { rateLimiterFactoryResolverProvider } from "eridu-tech/rate-limiter";
import { MemoryRateLimiterAdapter } from "eridu-tech/rate-limiter/memory-rate-limiter-adapter";
import { RedisRateLimiterAdapter } from "eridu-tech/rate-limiter/redis-rate-limiter-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memoryRateLimiterAdapter = new MemoryRateLimiterAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisRateLimiterAdapter = new RedisRateLimiterAdapter({
    database,
});
redisRateLimiterAdapter.init();

export type Adapters = "memory" | "redis";

const serde = new SuperJsonSerdeAdapter();

const memory = container.registerValue({
    label: "memoryRateLimiterAdapter",
    value: memoryRateLimiterAdapter,
});

const redis = container.registerValue({
    label: "redisRateLimiterAdapter",
    value: redisRateLimiterAdapter,
});

export const { rateLimiterFactoryResolver: rateLimiterFactoryResolverToken } =
    container.registerProvider(
        rateLimiterFactoryResolverProvider<Adapters>({
            serde,
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );
