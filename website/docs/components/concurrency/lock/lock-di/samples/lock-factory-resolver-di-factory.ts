import { LockFactoryResolver, ProxyLockFactoryResolver } from "eridu-tech/lock";
import { container } from "./container.js";
import { memoryLockAdapter } from "./memory-lock-adapter.js";
import { redisLockAdapter } from "./redis-lock-adapter.js";

type Adapters = "memory" | "redis";

const lockFactoryResolver = new LockFactoryResolver<Adapters>({
    adapters: {
        memory: memoryLockAdapter,
        redis: redisLockAdapter,
    },
    defaultAdapter: "memory",
});

lockFactoryResolver.init();

container.registerValue({
    token: LockFactoryResolver,
    value: lockFactoryResolver,
});

export const lockFactory = new ProxyLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(LockFactoryResolver);
    },
});

await container.init();
