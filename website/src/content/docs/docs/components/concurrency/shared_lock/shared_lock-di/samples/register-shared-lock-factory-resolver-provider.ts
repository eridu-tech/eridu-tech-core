import { sharedLockFactoryResolverProvider } from "eridu-tech/shared-lock";
import { MemorySharedLockAdapter } from "eridu-tech/shared-lock/memory-shared-lock-adapter";
import { RedisSharedLockAdapter } from "eridu-tech/shared-lock/redis-shared-lock-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memorySharedLockAdapter = new MemorySharedLockAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisSharedLockAdapter = new RedisSharedLockAdapter({ database });
redisSharedLockAdapter.init();

export type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memorySharedLockAdapter",
    value: memorySharedLockAdapter,
});

const redis = container.registerValue({
    label: "redisSharedLockAdapter",
    value: redisSharedLockAdapter,
});

export const { sharedLockFactoryResolver: sharedLockFactoryResolverToken } =
    container.registerProvider(
        sharedLockFactoryResolverProvider<Adapters>({
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );
