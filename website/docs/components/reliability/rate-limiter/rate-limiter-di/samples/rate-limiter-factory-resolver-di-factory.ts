import {
    RateLimiterFactoryResolver,
    ProxyRateLimiterFactoryResolver,
} from "eridu-tech/rate-limiter";
import { container } from "./container.js";
import { memoryRateLimiterAdapter } from "./memory-rate-limiter-adapter.js";
import { redisRateLimiterAdapter } from "./redis-rate-limiter-adapter.js";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";

type Adapters = "memory" | "redis";

const serde = new SuperJsonSerde();
const rateLimiterFactoryResolver = new RateLimiterFactoryResolver<Adapters>({
    serde,
    adapters: {
        memory: memoryRateLimiterAdapter,
        redis: redisRateLimiterAdapter,
    },
    defaultAdapter: "memory",
});

rateLimiterFactoryResolver.init();

container.registerValue({
    token: RateLimiterFactoryResolver,
    value: rateLimiterFactoryResolver,
});

export const rateLimiterFactory = new ProxyRateLimiterFactoryResolver<Adapters>(
    {
        get: () => {
            return container.resolveOrFail(RateLimiterFactoryResolver);
        },
    },
);

await container.init();
