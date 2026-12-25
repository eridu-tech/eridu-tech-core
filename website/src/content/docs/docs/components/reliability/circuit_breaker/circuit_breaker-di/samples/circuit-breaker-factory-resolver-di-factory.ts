import {
    ProxyCircuitBreakerFactoryResolver,
    circuitBreakerFactoryResolverProvider,
} from "eridu-tech/circuit-breaker";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";

import { container } from "./container.js";
import { memoryCircuitBreakerAdapter } from "./memory-circuit-breaker-adapter.js";
import { redisCircuitBreakerAdapter } from "./redis-circuit-breaker-adapter.js";

type Adapters = "memory" | "redis";

const serde = new SuperJsonSerde();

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

export const circuitBreakerFactory = new ProxyCircuitBreakerFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(circuitBreakerFactoryResolverToken);
    },
});

await container.init();
