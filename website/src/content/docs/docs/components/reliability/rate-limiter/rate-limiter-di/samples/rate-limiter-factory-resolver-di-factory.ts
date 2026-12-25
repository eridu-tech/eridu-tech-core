import {
    ProxyRateLimiterFactoryResolver,
    rateLimiterFactoryResolverProvider,
} from "eridu-tech/rate-limiter";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";

import { container } from "./container.js";
import { memoryRateLimiterAdapter } from "./memory-rate-limiter-adapter.js";
import { redisRateLimiterAdapter } from "./redis-rate-limiter-adapter.js";

type Adapters = "memory" | "redis";

const serde = new SuperJsonSerde();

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

export const rateLimiterFactory = new ProxyRateLimiterFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(rateLimiterFactoryResolverToken);
    },
});

await container.init();
