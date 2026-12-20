import { describe, expect, test } from "vitest";
import { z } from "zod";

import { cacheToken } from "@/cache/contracts/_module-exports.js";
import { cacheTokenToString } from "@/cache/implementations/derivables/cache/cache-token-to-string.js";

describe(
    "function: cacheTokenToString",
    { tags: ["Derivables", "Implementations", "Cache"] },
    () => {
        test("Should return the key when given a string", () => {
            expect(cacheTokenToString("myKey")).toBe("myKey");
        });
        test("Should return the cacheKey when given a CacheToken without schema", () => {
            expect(cacheTokenToString(cacheToken("myKey"))).toBe("myKey");
        });
        test("Should return the cacheKey when given a CacheToken with schema", () => {
            expect(
                cacheTokenToString(cacheToken("myKey", { schema: z.string() })),
            ).toBe("myKey");
        });
    },
);
