import { cacheToken } from "eridu-tech/cache/contracts";
import { TimeSpan } from "eridu-tech/time-span";

import { cache } from "./cache-initial-config.js";

const key = cacheToken("a");

await cache.put(key, 2);
await cache.put(key, 4, TimeSpan.fromSeconds(3));
