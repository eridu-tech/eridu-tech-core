import { genericToken, LIFETIME } from "eridu-tech/di/contracts";
import { EventBusResolver, ProxyEventBusResolver } from "eridu-tech/event-bus";
import { container } from "./container.js";
import { memoryEventBusAdapter } from "./memory-event-bus-adapter.js";
import { redisEventBusAdapter } from "./redis-event-bus-adapter.js";

type Adapters = "memory" | "redis";
type EventMap = {
    userCreated: {
        userId: string;
    };
};

const resolverToken =
    genericToken<EventBusResolver<Adapters, EventMap>>("eventBusResolver");
container.registerFactory({
    token: resolverToken,
    factory: () =>
        new EventBusResolver<Adapters, EventMap>({
            adapters: {
                memory: memoryEventBusAdapter,
                redis: redisEventBusAdapter,
            },
            defaultAdapter: "memory",
        }),
    onAfterInit: (resolver) => {
        resolver.init();
    },
    deps: {},
    lifetime: LIFETIME.SINGLETON,
});

export const eventBus = new ProxyEventBusResolver<Adapters, EventMap>({
    get: () => {
        return container.resolveOrFail(resolverToken);
    },
    onAfterInit: (listener) => {
        container.onAfterInit({ resolver: resolverToken }, async () => {
            await listener();
        });
    },
});

// Register listeners during application setup, before container.init()
await eventBus.addListener("userCreated", (event) => {
    console.log(event.userId);
});

await container.init();
