import {
    SharedLockFactoryResolver,
    ProxySharedLockFactoryResolver,
} from "eridu-tech/shared-lock";
import { container } from "./container.js";
import { memorySharedLockAdapter } from "./memory-shared-lock-adapter.js";
import { redisSharedLockAdapter } from "./redis-shared-lock-adapter.js";

type Adapters = "memory" | "redis";

const sharedLockFactoryResolver = new SharedLockFactoryResolver<Adapters>({
    adapters: {
        memory: memorySharedLockAdapter,
        redis: redisSharedLockAdapter,
    },
    defaultAdapter: "memory",
});

sharedLockFactoryResolver.init();

container.registerValue({
    token: SharedLockFactoryResolver,
    value: sharedLockFactoryResolver,
});

export const sharedLockFactory = new ProxySharedLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(SharedLockFactoryResolver);
    },
});

await container.init();
