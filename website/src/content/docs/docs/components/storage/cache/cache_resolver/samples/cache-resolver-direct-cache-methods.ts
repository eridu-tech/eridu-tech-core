import { cacheToken } from "eridu-tech/cache/contracts";

import { cacheResolver } from "./cache-resolver-initial-config.js";

// Delegates to the default adapter (memory)
const key = cacheToken("user/jose@gmail.com");

await cacheResolver.put(key, {
    name: "Jose",
    age: 20,
});

const user = await cacheResolver.get(key);
