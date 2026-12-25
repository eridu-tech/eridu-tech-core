import { Cache } from "eridu-tech/cache";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { withCachePrefix } from "eridu-tech/cache/plugins";
import { withPlugin } from "eridu-tech/middleware";

import { container } from "./container.js";

import type { ICacheAdapter } from "eridu-tech/cache/contracts";

export const adapterToken = container.registerFactory({
    label: "CacheAdapter",
    deps: {},
    factory: () => new MemoryCacheAdapter() as ICacheAdapter,
    // Applied by the container; consumers receive the enhanced instance
    enhance: withPlugin<ICacheAdapter>(withCachePrefix("app:")),
});

export const cacheToken = container.registerFactory({
    label: "Cache",
    deps: { adapter: adapterToken },
    factory: ({ adapter }) => new Cache({ adapter }),
});
