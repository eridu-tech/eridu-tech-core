import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { LockFactory } from "eridu-tech/lock";
import { RedisLockAdapter } from "eridu-tech/lock/redis-lock-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { ILock } from "eridu-tech/lock/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const lockSentEvent = eventToken<{ lock: ILock }>("sending-lock-over-network");
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const redisLockAdapter = new RedisLockAdapter({ database: redis });
redisLockAdapter.init();

const lockFactory = new LockFactory({
    serde,
    adapter: redisLockAdapter,
});
const lock = lockFactory.create("resource");

// We are sending the lock over the network to other servers.
await eventBus.dispatch(lockSentEvent, {
    lock,
});

// The other servers will recieve the serialized lock and automattically deserialize it.
await eventBus.addListener(lockSentEvent, ({ lock }) => {
    // The lock is deserialized and can be used
    console.log("LOCK:", lock);
});
