import { beforeEach, describe, expect, test, vi } from "vitest";

import { NoOpCacheAdapter } from "@/cache-new/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import {
    Cache,
    CacheResolver,
} from "@/cache-new/implementations/derivables/_module-exports.js";
import { withCacheFactory } from "@/cache-new/implementations/middlewares/with-cache-factory/with-cache-factory.js";
import { use } from "@/middleware/implementations/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

describe(
    "function: withCacheFactory",
    { tags: ["Memory", "Middlewares", "Implementations", "Cache"] },
    () => {
        const cacheResolver = new CacheResolver<"memory">({
            adapters: { memory: new NoOpCacheAdapter() },
            defaultAdapter: "memory",
        });
        cacheResolver.init();

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        test("Should call getOrPut with the key, loader and ttl", async () => {
            const spy = vi.spyOn(Cache.prototype, "getOrPut");

            const withCache = withCacheFactory(cacheResolver);

            async function fn(_value: string): Promise<void> {}
            const key = "key";
            const ttl = TimeSpan.fromSeconds(20);
            await use(
                fn,
                withCache({
                    ttl,
                    key: ([value]) => value,
                }),
            )(key);

            expect(spy).toHaveBeenCalledExactlyOnceWith(
                key,
                expect.any(Function),
                { ttl },
            );
        });

        test("Should cache using the selected adapter", async () => {
            const useSpy = vi.spyOn(cacheResolver, "use");
            const getOrPutSpy = vi.spyOn(Cache.prototype, "getOrPut");

            const withCache = withCacheFactory(cacheResolver);

            async function fn(_value: string): Promise<void> {}
            await use(
                fn,
                withCache.use("memory")({
                    key: ([value]) => value,
                }),
            )("key");

            expect(useSpy).toHaveBeenCalledExactlyOnceWith("memory");
            expect(getOrPutSpy).toHaveBeenCalledOnce();
        });
    },
);
