import { cacheResolverProvider } from "eridu-tech/cache";
import { NoOpCacheAdapter } from "eridu-tech/cache/no-op-cache-adapter";

import { container } from "./container.js";

const cacheAdapter = container.registerValue({
    label: "cacheAdapter",
    value: new NoOpCacheAdapter(),
});

export const { cacheResolver: cacheResolverToken } = container.registerProvider(
    cacheResolverProvider({
        adapters: { default: cacheAdapter },
        defaultAdapter: "default",
    }),
);
