import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { cacheAdapterTestSuite } from "eridu-tech/cache/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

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
