import { describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { toSessionAdapters } from "@/session/impl/core/session-resolver-provider/to-session-adapters.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { SessionData } from "@/session/contracts/_module-exports.js";

describe("function: toSessionAdapters", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    const TTL = TimeSpan.fromMinutes(5);

    test("Should keep session adapters as they are", () => {
        const adapter = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });

        const adapters = toSessionAdapters<"primary">({
            primary: adapter,
        });

        expect(adapters.primary).toBe(adapter);
    });
    test("Should wrap cache adapters in a CacheSessionAdapter", async () => {
        const adapters = toSessionAdapters<"primary">({
            primary: new MemoryCacheAdapter<SessionData | string>(),
        });

        expect(adapters.primary).toBeInstanceOf(CacheSessionAdapter);

        await adapters.primary?.put("session-id", { userId: "1" }, TTL);

        expect(await adapters.primary?.get("session-id")).toStrictEqual({ userId: "1" });
    });
    test("Should skip undefined adapters", () => {
        const adapter = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });

        const adapters = toSessionAdapters<"primary" | "secondary">({
            primary: adapter,
        });

        expect(adapters.secondary).toBeUndefined();
    });
    test("Should return an empty registry when no adapters are given", () => {
        expect(toSessionAdapters({})).toStrictEqual({});
    });
});
