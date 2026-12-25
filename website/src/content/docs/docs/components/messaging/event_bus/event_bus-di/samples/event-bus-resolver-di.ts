import { ProxyEventBusResolver, eventBusResolverProvider } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";

import { container, executionContext } from "./container.js";
import { memoryEventBusAdapter } from "./memory-event-bus-adapter.js";
import { redisEventBusAdapter } from "./redis-event-bus-adapter.js";

type Adapters = "memory" | "redis";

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

export const eventBus = new ProxyEventBusResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(resolverToken);
    },
    onAfterInit: (listener) => {
        container.onAfterInit({ resolver: resolverToken }, async () => {
            await listener();
        });
    },
});

export const userCreatedEvent = eventToken<{ userId: string }>("userCreated");

// Register listeners during application setup, before container.init()
await eventBus.addListener(userCreatedEvent, (event) => {
    console.log(event.userId);
});

await container.init();
