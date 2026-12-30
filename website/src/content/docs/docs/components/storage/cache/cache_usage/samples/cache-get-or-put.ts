import { cacheToken } from "eridu-tech/cache/contracts";
import { TimeSpan } from "eridu-tech/time-span";

import { cache } from "./cache-initial-config.js";

// A plain value is stored on a miss.
await cache.getOrPut(cacheToken("ab"), 1);

// A function runs on a miss; concurrent callers share the lock.
await cache.getOrPut(
    cacheToken("user/1"),
    async () => {
        const response = await fetch("/api/users/1");
        return response.json();
    },
    {
        ttl: TimeSpan.fromMinutes(5),
        lockTtl: TimeSpan.fromSeconds(10),
    },
);
