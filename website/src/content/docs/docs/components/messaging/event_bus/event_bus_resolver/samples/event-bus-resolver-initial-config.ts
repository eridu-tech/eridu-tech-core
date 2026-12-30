import { EventBusResolver } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";
import { z } from "zod";

export const addEvent = eventToken<{ a: 1; b: 2 }>("add", {
    schema: z.object({
        a: z.literal(1),
        b: z.literal(2),
    }),
});

const serde = new SuperJsonSerdeAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

export const eventBusResolver = new EventBusResolver<"memory" | "redis">({
    adapters: {
        memory: new MemoryEventBusAdapter(),
        redis: new RedisEventBusAdapter({
            client: database,
            serde,
        }),
    },
    // You can set an optional default adapter
    defaultAdapter: "memory",
});

await eventBusResolver.init();
