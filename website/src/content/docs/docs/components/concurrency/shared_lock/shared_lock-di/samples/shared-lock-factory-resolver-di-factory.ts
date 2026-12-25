import {
    ProxySharedLockFactoryResolver,
    sharedLockFactoryResolverProvider,
} from "eridu-tech/shared-lock";

import { container } from "./container.js";
import { memorySharedLockAdapter } from "./memory-shared-lock-adapter.js";
import { redisSharedLockAdapter } from "./redis-shared-lock-adapter.js";

type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memorySharedLockAdapter",
    value: memorySharedLockAdapter,
});

const redis = container.registerValue({
    label: "redisSharedLockAdapter",
    value: redisSharedLockAdapter,
});

export const { sharedLockFactoryResolver: sharedLockFactoryResolverToken } =
    container.registerProvider(
        sharedLockFactoryResolverProvider<Adapters>({
            adapters: {
                memory,
                redis,
            },
            defaultAdapter: "memory",
        }),
    );

export const sharedLockFactory = new ProxySharedLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(sharedLockFactoryResolverToken);
    },
});

await container.init();
