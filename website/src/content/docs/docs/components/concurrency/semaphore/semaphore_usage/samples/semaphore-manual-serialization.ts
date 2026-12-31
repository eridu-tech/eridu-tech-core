import { SemaphoreFactory } from "eridu-tech/semaphore";
import { RedisSemaphoreAdapter } from "eridu-tech/semaphore/redis-semaphore-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

const serde = new SuperJsonSerdeAdapter();

const redisClient = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redisClient.connect();

const redisSemaphoreAdapter = new RedisSemaphoreAdapter({
    database: redisClient,
});
redisSemaphoreAdapter.init();

const semaphoreFactory = new SemaphoreFactory({
    // You can laso pass in an array of Serde class instances
    serde,
    adapter: redisSemaphoreAdapter,
});

const semaphore = semaphoreFactory.create("resource", {
    limit: 2,
});
const serializedSemaphore = serde.serialize(semaphore);
const deserializedSemaphore = serde.deserialize(serializedSemaphore);
