import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { SemaphoreFactory } from "eridu-tech/semaphore";
import { RedisSemaphoreAdapter } from "eridu-tech/semaphore/redis-semaphore-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { ISemaphore } from "eridu-tech/semaphore/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const semaphoreSentEvent = eventToken<{ semaphore: ISemaphore }>("sending-semaphore-over-network");
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const redisSemaphoreAdapter = new RedisSemaphoreAdapter({ database: redis });
redisSemaphoreAdapter.init();

const semaphoreFactory = new SemaphoreFactory({
    serde,
    adapter: redisSemaphoreAdapter,
});
const semaphore = semaphoreFactory.create("resource", {
    limit: 2,
});

// We are sending the semaphore over the network to other servers.
await eventBus.dispatch(semaphoreSentEvent, {
    semaphore,
});

// The other servers will recieve the serialized semaphore and automattically deserialize it.
await eventBus.addListener(semaphoreSentEvent, ({ semaphore }) => {
    // The semaphore is deserialized and can be used
    console.log("SEMAPHORE:", semaphore);
});
