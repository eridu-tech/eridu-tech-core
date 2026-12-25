import { Cache } from "eridu-tech/cache";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { cacheTestSuite } from "eridu-tech/cache/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MyCache", () => {
    cacheTestSuite({
        createCache: () =>
            new Cache({
                adapter: new MemoryCacheAdapter(),
            }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
