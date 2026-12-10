import {
    CircuitBreakerFactoryResolver,
    ProxyCircuitBreakerFactoryResolver,
} from "eridu-tech/circuit-breaker";
import { container } from "./container.js";
import { memoryCircuitBreakerAdapter } from "./memory-circuit-breaker-adapter.js";
import { redisCircuitBreakerAdapter } from "./redis-circuit-breaker-adapter.js";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";

type Adapters = "memory" | "redis";

const serde = new SuperJsonSerde();
const circuitBreakerFactoryResolver =
    new CircuitBreakerFactoryResolver<Adapters>({
        serde,
        adapters: {
            memory: memoryCircuitBreakerAdapter,
            redis: redisCircuitBreakerAdapter,
        },
        defaultAdapter: "memory",
    });

circuitBreakerFactoryResolver.init();

container.registerValue({
    token: CircuitBreakerFactoryResolver,
    value: circuitBreakerFactoryResolver,
});

export const circuitBreakerFactory =
    new ProxyCircuitBreakerFactoryResolver<Adapters>({
        get: () => {
            return container.resolveOrFail(CircuitBreakerFactoryResolver);
        },
    });

await container.init();
