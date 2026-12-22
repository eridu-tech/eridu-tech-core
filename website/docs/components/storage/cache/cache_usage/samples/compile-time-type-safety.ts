import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

type IUser = {
    name: string;
    email: string;
    age: number;
};

const cache = new Cache({
    adapter: new MemoryCacheAdapter(),
});
const userToken = cacheToken<IUser>("a");

// A typescript error will occur because the type is not matching.
// oxlint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
await cache.put(userToken, "asd");
