import { beforeEach, describe, expect, test } from "vitest";

import { MemoryCacheAdapter } from "@/cache-new/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { Cache } from "@/cache-new/implementations/derivables/_module-exports.js";
import { cacheTestSuite } from "@/cache-new/implementations/test-utilities/_module-exports.js";

describe(
    "class: Cache",
    { tags: ["Memory", "Derivables", "Implementations", "Cache"] },
    () => {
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
    },
);
