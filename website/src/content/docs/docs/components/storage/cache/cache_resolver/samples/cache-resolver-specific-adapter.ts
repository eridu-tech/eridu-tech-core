import { cacheToken } from "eridu-tech/cache/contracts";

import { cacheResolver } from "./cache-resolver-initial-config.js";

await cacheResolver.use("redis").put(cacheToken("user/jose@gmail.com"), {
    name: "Jose",
    age: 20,
});
