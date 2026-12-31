import { eventBusResolverProvider } from "eridu-tech/event-bus";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import { container } from "./container.js";

const memoryEventBusAdapter = new MemoryEventBusAdapter();

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const redisEventBusAdapter = new RedisEventBusAdapter({
    client: database,
    serde: new SuperJsonSerdeAdapter(),
});

export type Adapters = "memory" | "redis";

const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);

const memory = container.registerValue({
    label: "memoryEventBusAdapter",
    value: memoryEventBusAdapter,
});

const redis = container.registerValue({
    label: "redisEventBusAdapter",
    value: redisEventBusAdapter,
});

export const { eventBusResolver: resolverToken } = container.registerProvider(
    eventBusResolverProvider<Adapters>({
        adapters: {
            memory,
            redis,
        },
        defaultAdapter: "memory",
    }),
);
