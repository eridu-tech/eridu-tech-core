import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { RateLimiterFactory } from "eridu-tech/rate-limiter";
import { RedisRateLimiterAdapter } from "eridu-tech/rate-limiter/redis-rate-limiter-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { IRateLimiter } from "eridu-tech/rate-limiter/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const rateLimiterSentEvent = eventToken<{ rateLimiter: IRateLimiter }>(
    "sending-rate-limiter-over-network",
);
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const redisRateLimiterAdapter = new RedisRateLimiterAdapter({
    database: redis,
});
redisRateLimiterAdapter.init();

const rateLimiterFactory = new RateLimiterFactory({
    serde,
    adapter: redisRateLimiterAdapter,
});
const rateLimiter = rateLimiterFactory.create("resource", {
    limit: 10,
});

// We are sending the rateLimiter over the network to other servers.
await eventBus.dispatch(rateLimiterSentEvent, {
    rateLimiter,
});

// The other servers will recieve the serialized rateLimiter and automattically deserialize it.
await eventBus.addListener(rateLimiterSentEvent, ({ rateLimiter }) => {
    // The rateLimiter is deserialized and can be used
    console.log("RATE_LIMITER:", rateLimiter);
});
