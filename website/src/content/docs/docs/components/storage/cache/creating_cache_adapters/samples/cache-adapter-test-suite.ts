import { beforeEach, describe, expect, test } from "vite-plus/test";
import { cacheAdapterTestSuite } from "eridu-tech/cache/test-utilities";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

describe("class: MyCacheAdapter", () => {
    cacheAdapterTestSuite({
        createAdapter: () => new MemoryCacheAdapter(),
        // Enable tests for the optional atomic adapter methods
        includeGetAndRemove: true,
        includeGetOrPut: true,
        test,
        beforeEach,
        expect,
        describe,
    });
});
