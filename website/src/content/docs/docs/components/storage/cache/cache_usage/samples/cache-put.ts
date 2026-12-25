import { TimeSpan } from "eridu-tech/time-span";

import { cache } from "./cache-initial-config.js";

await cache.put("a", 2);
await cache.put("a", 4, TimeSpan.fromSeconds(3));
