import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { RedisCacheAdapter } from "eridu-tech/cache/redis-cache-adapter";
import { ListCollection } from "eridu-tech/collection";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { ICollection } from "eridu-tech/collection/contracts";

const serde = new SuperJsonSerdeAdapter();
serde.registerCustom(ListCollection.serdeTransformer);

const database = new Redis("YOUR_REDIS_CONNECTION_STRING", {
    lazyConnect: true,
});
await database.connect();

const cache = new Cache({
    adapter: new RedisCacheAdapter({
        database,
        serde,
    }),
});

const listCollection = new ListCollection(["a", "b", "c", "d", "e"]);
const listToken = cacheToken<ICollection<string>>("list");

await cache.put(listToken, listCollection);

const deserializedListCollection = await cache.get(listToken);
if (deserializedListCollection) {
    // Logs "c"
    console.log(deserializedListCollection.getOrFail(2));
}
