import { RedisCacheAdapter } from "eridu-tech/cache/redis-cache-adapter";

import { database, serde } from "./redis-cache-adapter-setup.js";

export const redisCacheAdapter = new RedisCacheAdapter({
    database,
    serde,
});

// You need to initialize the adapter once before using it.
// During the initialization the Lua-backed commands are defined on the client.
redisCacheAdapter.init();
