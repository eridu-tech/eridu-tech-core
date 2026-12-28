import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { Session } from "@/session/impl/core/session/_module.js";
import { sessionTestSuite } from "@/session/impl/test-utilities/_module-exports.js";

describe("class: Session", { tags: ["Core", "Impl", "Session"] }, () => {
    sessionTestSuite({
        createSession: () =>
            new Session({
                adapter: new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                }),
            }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
