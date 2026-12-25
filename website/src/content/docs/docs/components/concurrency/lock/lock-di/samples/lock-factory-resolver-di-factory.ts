import { ProxyLockFactoryResolver, lockFactoryResolverProvider } from "eridu-tech/lock";

import { container } from "./container.js";
import { memoryLockAdapter } from "./memory-lock-adapter.js";
import { redisLockAdapter } from "./redis-lock-adapter.js";

type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memoryLockAdapter",
    value: memoryLockAdapter,
});

const redis = container.registerValue({
    label: "redisLockAdapter",
    value: redisLockAdapter,
});

export const { lockFactoryResolver: lockFactoryResolverToken } = container.registerProvider(
    lockFactoryResolverProvider<Adapters>({
        adapters: {
            memory,
            redis,
        },
        defaultAdapter: "memory",
    }),
);

export const lockFactory = new ProxyLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(lockFactoryResolverToken);
    },
});

await container.init();
