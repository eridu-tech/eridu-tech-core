import { cacheToken } from "eridu-tech/cache/contracts";

import { cache } from "./cache-resolver-di-factory.js";

// Uses the adapter configured as the default (memory)
await cache.put(cacheToken("user/jose@gmail.com"), {
    name: "Jose",
    age: 20,
});
