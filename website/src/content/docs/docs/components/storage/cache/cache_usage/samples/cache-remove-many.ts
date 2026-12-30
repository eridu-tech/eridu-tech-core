import { cacheToken } from "eridu-tech/cache/contracts";

import { cache } from "./cache-initial-config.js";

await cache.removeMany([cacheToken("a"), cacheToken("b")]);
