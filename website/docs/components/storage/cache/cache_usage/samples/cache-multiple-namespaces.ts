import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

const cacheAdapter = new MemoryCacheAdapter();

type IUser = {
    name: string;
    email: string;
    age: number;
};
const userCache = new Cache({
    adapter: cacheAdapter,
});
const userToken = cacheToken<IUser>("user:1");

type IProduct = {
    name: string;
    price: number;
};
const productCache = new Cache({
    adapter: cacheAdapter,
});
const productToken = cacheToken<IProduct>("product:1");

console.log(userToken, productToken);
