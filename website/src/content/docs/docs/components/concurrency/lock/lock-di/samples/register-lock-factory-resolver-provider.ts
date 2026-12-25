import { lockFactoryResolverProvider } from "eridu-tech/lock";
import { MemoryLockAdapter } from "eridu-tech/lock/memory-lock-adapter";
import { RedisLockAdapter } from "eridu-tech/lock/redis-lock-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memoryLockAdapter = new MemoryLockAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisLockAdapter = new RedisLockAdapter({ database });
redisLockAdapter.init();

export type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memoryLockAdapter",
    value: memoryLockAdapter,
});

const redis = container.registerValue({
    label: "redisLockAdapter",
    value: redisLockAdapter,
});

export const { lockFactoryResolver: lockFactoryResolverToken } = container.registerProvider(
    lockFactoryResolverProvider<Adapters>({
        adapters: {
            memory,
            redis,
        },
        defaultAdapter: "memory",
    }),
);
