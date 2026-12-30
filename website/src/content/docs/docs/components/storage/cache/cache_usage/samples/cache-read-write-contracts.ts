import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

import type { ICache, IReadableCache } from "eridu-tech/cache/contracts";

async function readingFunc(cache: IReadableCache): Promise<void> {
    // You cannot access write methods like put or getOrPut
    // You will get typescript error if you try

    console.log("reading only:", await cache.get(cacheToken("a")));
}
async function manipulatingFunc(cache: ICache): Promise<void> {
    // You will get typescript error if you try

    const key = cacheToken("a");

    await cache.put(key, 1);
    console.log("writing and reading:", await cache.get(key));
}

const cache = new Cache({
    adapter: new MemoryCacheAdapter(),
});
await manipulatingFunc(cache);
await readingFunc(cache);
