import { describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { isSessionAdapter } from "@/session/impl/core/session-resolver-provider/is-session-adapter.js";

import type { SessionData } from "@/session/contracts/_module-exports.js";

describe("function: isSessionAdapter", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    test("Should return true for a session adapter", () => {
        const adapter = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });

        expect(isSessionAdapter(adapter)).toBe(true);
    });
    test("Should return false for a cache adapter", () => {
        const adapter = new MemoryCacheAdapter<SessionData | string>();

        expect(isSessionAdapter(adapter)).toBe(false);
    });
});
