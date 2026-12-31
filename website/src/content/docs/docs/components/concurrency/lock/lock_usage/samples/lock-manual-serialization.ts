import { LockFactory } from "eridu-tech/lock";
import { RedisLockAdapter } from "eridu-tech/lock/redis-lock-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

const serde = new SuperJsonSerdeAdapter();

const redisClient = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redisClient.connect();

const redisLockAdapter = new RedisLockAdapter({ database: redisClient });
redisLockAdapter.init();

const lockFactory = new LockFactory({
    // You can laso pass in an array of Serde class instances
    serde,
    adapter: redisLockAdapter,
});

const lock = lockFactory.create("resource");
const serializedLock = serde.serialize(lock);
const deserializedLock = serde.deserialize(serializedLock);
