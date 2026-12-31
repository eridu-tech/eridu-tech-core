import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { sessionAdapterTestSuite } from "@/session/impl/test-utilities/_module-exports.js";

describe("class: CacheSessionAdapter", { tags: ["Memory", "Adapters", "Impl", "Session"] }, () => {
    sessionAdapterTestSuite({
        createAdapter: () =>
            new CacheSessionAdapter({
                adapter: new MemoryCacheAdapter(),
            }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
