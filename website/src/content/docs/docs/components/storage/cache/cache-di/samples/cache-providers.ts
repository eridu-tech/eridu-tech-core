import { cacheResolverProvider } from "eridu-tech/cache";
import { memoryCacheProvider } from "eridu-tech/cache/memory-cache-adapter";

import { container } from "./container.js";

const { memoryCache } = container.registerProvider(memoryCacheProvider());

export const { cacheResolver } = container.registerProvider(
    cacheResolverProvider<"memory">({
        adapters: {
            memory: memoryCache,
        },
        defaultAdapter: "memory",
    }),
);

await container.init();
