import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { SharedLockFactory } from "eridu-tech/shared-lock";
import { RedisSharedLockAdapter } from "eridu-tech/shared-lock/redis-shared-lock-adapter";
import { Redis } from "ioredis";

import type { ISharedLock } from "eridu-tech/shared-lock/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const sharedLockSentEvent = eventToken<{ sharedLock: ISharedLock }>(
    "sending-shared-lock-over-network",
);
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const redisSharedLockAdapter = new RedisSharedLockAdapter({ database: redis });
redisSharedLockAdapter.init();

const sharedLockFactory = new SharedLockFactory({
    serde,
    adapter: redisSharedLockAdapter,
});
const sharedLock = sharedLockFactory.create("resource", {
    limit: 2,
});

// We are sending the shared-lock over the network to other servers.
await eventBus.dispatch(sharedLockSentEvent, {
    sharedLock,
});

// The other servers will recieve the serialized shared-lock and automattically deserialize it.
await eventBus.addListener(sharedLockSentEvent, ({ sharedLock }) => {
    // The shared-lock is deserialized and can be used
    console.log("SHARED_LOCK:", sharedLock);
});
