import { CacheResolver, ProxyCacheResolver } from "eridu-tech/cache";
import { container } from "./container.js";
import { memoryCacheAdapter } from "./memory-cache-adapter.js";
import { redisCacheAdapter } from "./redis-cache-adapter.js";

type Adapters = "memory" | "redis";

const cacheResolver = new CacheResolver<Adapters>({
    adapters: {
        memory: memoryCacheAdapter,
        redis: redisCacheAdapter,
    },
    defaultAdapter: "memory",
});

cacheResolver.init();

container.registerValue({
    token: CacheResolver,
    value: cacheResolver,
});

export const cache = new ProxyCacheResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(CacheResolver);
    },
});

await container.init();
