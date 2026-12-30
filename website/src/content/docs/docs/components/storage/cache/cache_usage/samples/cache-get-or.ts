import { cacheToken } from "eridu-tech/cache/contracts";

import { cache } from "./cache-initial-config.js";

await cache.getOr(cacheToken("ab"), 1);
await cache.getOr(cacheToken("cd"), async () => 2);
