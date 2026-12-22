import { describe, expect, test } from "vite-plus/test";

import {
    isCacheError,
    KeyNotFoundCacheError,
    UnableToGetCacheError,
    UnableToPutCacheError,
    UnableToRemoveByPrefixCacheError,
    UnableToRemoveManyCacheError,
} from "@/cache/contracts/cache.errors.js";

describe("file: cache.errors.ts", { tags: ["Contracts", "Cache"] }, () => {
    describe("function: isCacheError", () => {
        test("Should return true when given KeyNotFoundCacheError instance", () => {
            const error = KeyNotFoundCacheError.create("a");
            expect(isCacheError(error)).toBe(true);
        });
        test("Should return true when given UnableToGetCacheError instance", () => {
            const error = UnableToGetCacheError.create("a");
            expect(isCacheError(error)).toBe(true);
        });
        test("Should return true when given UnableToPutCacheError instance", () => {
            const error = UnableToPutCacheError.create("a");
            expect(isCacheError(error)).toBe(true);
        });
        test("Should return true when given UnableToRemoveManyCacheError instance", () => {
            const error = UnableToRemoveManyCacheError.create(["a", "b"]);
            expect(isCacheError(error)).toBe(true);
        });
        test("Should return true when given UnableToRemoveByPrefixCacheError instance", () => {
            const error = UnableToRemoveByPrefixCacheError.create("a");
            expect(isCacheError(error)).toBe(true);
        });
        test("Should return false when given a generic Error instance", () => {
            expect(isCacheError(new Error("generic"))).toBe(false);
        });
        test("Should return false when given a non-error value", () => {
            expect(isCacheError("")).toBe(false);
            expect(isCacheError(null)).toBe(false);
        });
    });
});
