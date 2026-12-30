import { circuitBreakerFactoryResolverProvider } from "eridu-tech/circuit-breaker";
import { MemoryCircuitBreakerAdapter } from "eridu-tech/circuit-breaker/memory-circuit-breaker-adapter";
import { RedisCircuitBreakerAdapter } from "eridu-tech/circuit-breaker/redis-circuit-breaker-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memoryCircuitBreakerAdapter = new MemoryCircuitBreakerAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisCircuitBreakerAdapter = new RedisCircuitBreakerAdapter({
    database,
});
redisCircuitBreakerAdapter.init();

export type Adapters = "memory" | "redis";

const serde = new SuperJsonSerdeAdapter();

const memory = container.registerValue({
    label: "memoryCircuitBreakerAdapter",
    value: memoryCircuitBreakerAdapter,
});

const redis = container.registerValue({
    label: "redisCircuitBreakerAdapter",
    value: redisCircuitBreakerAdapter,
});

export const { circuitBreakerFactoryResolver: circuitBreakerFactoryResolverToken } =
    container.registerProvider(
        circuitBreakerFactoryResolverProvider<Adapters>({
            serde,
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );
