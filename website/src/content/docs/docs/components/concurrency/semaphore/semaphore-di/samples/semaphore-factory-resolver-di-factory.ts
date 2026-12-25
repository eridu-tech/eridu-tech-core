import {
    ProxySemaphoreFactoryResolver,
    semaphoreFactoryResolverProvider,
} from "eridu-tech/semaphore";

import { container } from "./container.js";
import { memorySemaphoreAdapter } from "./memory-semaphore-adapter.js";
import { redisSemaphoreAdapter } from "./redis-semaphore-adapter.js";

type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memorySemaphoreAdapter",
    value: memorySemaphoreAdapter,
});

const redis = container.registerValue({
    label: "redisSemaphoreAdapter",
    value: redisSemaphoreAdapter,
});

export const { semaphoreFactoryResolver: semaphoreFactoryResolverToken } =
    container.registerProvider(
        semaphoreFactoryResolverProvider<Adapters>({
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );

export const semaphoreFactory = new ProxySemaphoreFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(semaphoreFactoryResolverToken);
    },
});

await container.init();
