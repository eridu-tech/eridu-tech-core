import { semaphoreFactoryResolverProvider } from "eridu-tech/semaphore";
import { MemorySemaphoreAdapter } from "eridu-tech/semaphore/memory-semaphore-adapter";
import { RedisSemaphoreAdapter } from "eridu-tech/semaphore/redis-semaphore-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memorySemaphoreAdapter = new MemorySemaphoreAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisSemaphoreAdapter = new RedisSemaphoreAdapter({ database });
redisSemaphoreAdapter.init();

export type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memorySemaphoreAdapter",
    value: memorySemaphoreAdapter,
});

const redis = container.registerValue({
    label: "redisSemaphoreAdapter",
    value: redisSemaphoreAdapter,
});

export const { semaphoreFactoryResolver: semaphoreFactoryResolverToken } =
    container.registerProvider(
        semaphoreFactoryResolverProvider<Adapters>({
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );
