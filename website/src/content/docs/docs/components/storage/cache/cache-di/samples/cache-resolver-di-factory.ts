import { ProxyCacheResolver, cacheResolverProvider } from "eridu-tech/cache";

import { container } from "./container.js";
import { memoryCacheAdapter } from "./memory-cache-adapter.js";
import { redisCacheAdapter } from "./redis-cache-adapter.js";

type Adapters = "memory" | "redis";

const memory = container.registerValue({
    label: "memoryCacheAdapter",
    value: memoryCacheAdapter,
});

const redis = container.registerValue({
    label: "redisCacheAdapter",
    value: redisCacheAdapter,
});

export const { cacheResolver: cacheResolverToken } = container.registerProvider(
    cacheResolverProvider<Adapters>({
        adapters: {
            memory,
            redis,
        },
        defaultAdapter: "memory",
    }),
);

export const cache = new ProxyCacheResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(cacheResolverToken);
    },
});

await container.init();
