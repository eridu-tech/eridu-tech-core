import {
    SemaphoreFactoryResolver,
    ProxySemaphoreFactoryResolver,
} from "eridu-tech/semaphore";
import { container } from "./container.js";
import { memorySemaphoreAdapter } from "./memory-semaphore-adapter.js";
import { redisSemaphoreAdapter } from "./redis-semaphore-adapter.js";

type Adapters = "memory" | "redis";

const semaphoreFactoryResolver = new SemaphoreFactoryResolver<Adapters>({
    adapters: {
        memory: memorySemaphoreAdapter,
        redis: redisSemaphoreAdapter,
    },
    defaultAdapter: "memory",
});

semaphoreFactoryResolver.init();

container.registerValue({
    token: SemaphoreFactoryResolver,
    value: semaphoreFactoryResolver,
});

export const semaphoreFactory = new ProxySemaphoreFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(SemaphoreFactoryResolver);
    },
});

await container.init();
