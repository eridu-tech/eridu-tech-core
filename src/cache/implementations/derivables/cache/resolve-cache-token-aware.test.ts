import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { cacheToken } from "@/cache/contracts/_module-exports.js";
import { resolveCacheTokenAware } from "@/cache/implementations/derivables/cache/resolve-cache-token-aware.js";

describe(
    "function: resolveCacheTokenAware",
    { tags: ["Derivables", "Implementations", "Cache"] },
    () => {
        test("Should wrap a string key in a CacheToken", () => {
            expect(resolveCacheTokenAware("myKey")).toStrictEqual({
                cacheKey: "myKey",
            });
        });
        test("Should return the given CacheToken unchanged", () => {
            const token = cacheToken("myKey", { schema: z.string() });

            expect(resolveCacheTokenAware(token)).toBe(token);
        });
    },
);
