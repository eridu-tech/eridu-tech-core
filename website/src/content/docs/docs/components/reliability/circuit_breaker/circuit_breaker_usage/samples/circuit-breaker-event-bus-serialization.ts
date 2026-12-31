import { CircuitBreakerFactory } from "eridu-tech/circuit-breaker";
import { RedisCircuitBreakerAdapter } from "eridu-tech/circuit-breaker/redis-circuit-breaker-adapter";
import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { ICircuitBreaker } from "eridu-tech/circuit-breaker/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const circuitBreakerSentEvent = eventToken<{ circuitBreaker: ICircuitBreaker }>(
    "sending-circuit-breaker-over-network",
);
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const redisCircuitBreakerAdapter = new RedisCircuitBreakerAdapter({
    database: redis,
});
redisCircuitBreakerAdapter.init();

const circuitBreakerFactory = new CircuitBreakerFactory({
    serde,
    adapter: redisCircuitBreakerAdapter,
});
const circuitBreaker = circuitBreakerFactory.create("resource");

// We are sending the circuitBreaker over the network to other servers.
await eventBus.dispatch(circuitBreakerSentEvent, {
    circuitBreaker,
});

// The other servers will recieve the serialized circuitBreaker and automattically deserialize it.
await eventBus.addListener(circuitBreakerSentEvent, ({ circuitBreaker }) => {
    // The circuitBreaker is deserialized and can be used
    console.log("CIRCUIT_BREAKER:", circuitBreaker);
});
