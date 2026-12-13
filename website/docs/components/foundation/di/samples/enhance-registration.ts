import { Cache } from "eridu-tech/cache";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { withCachePrefix } from "eridu-tech/cache/plugins";
import { LIFETIME } from "eridu-tech/di/contracts";
import { withPlugin } from "eridu-tech/middleware";
import { container } from "./container.js";

import type { ICacheAdapter } from "eridu-tech/cache/contracts";

container.registerFactory({
    token: Cache,
    factory: () => new Cache({ adapter: new MemoryCacheAdapter() }),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    // Applied by the container; consumers receive the enhanced instance
    enhance: withPlugin<ICacheAdapter>(withCachePrefix("app:")),
});
