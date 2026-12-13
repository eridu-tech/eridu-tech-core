import { beforeEach, describe, expect, test, vi } from "vitest";

import {
    UnableToGetCacheError,
    UnableToPutCacheError,
    UnableToRemoveByPrefixCacheError,
    UnableToRemoveManyCacheError,
} from "@/cache/contracts/_module-exports.js";
import { MemoryCacheAdapter } from "@/cache/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { Cache } from "@/cache/implementations/derivables/_module-exports.js";
import { cacheTestSuite } from "@/cache/implementations/test-utilities/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";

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

        describe("Unexpected adapter error handling:", () => {
            const unexpectedError = new Error("Unexpected adapter error");
            const key = "a";
            const value = "value";

            test("Should reject with UnableToGetCacheError when adapter get fails", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn().mockRejectedValue(unexpectedError),
                    put: vi.fn(),
                    removeMany: vi.fn(),
                    removeByPrefix: vi.fn(),
                };
                const cache = new Cache({ adapter });

                const promise = cache.get(key);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToGetCacheError when adapter get fails during getAndRemove", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn().mockRejectedValue(unexpectedError),
                    put: vi.fn(),
                    removeMany: vi.fn(),
                    removeByPrefix: vi.fn(),
                };
                const cache = new Cache({ adapter });

                const promise = cache.getAndRemove(key);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToPutCacheError when adapter put fails during getOrPut", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn().mockResolvedValue(null),
                    put: vi.fn().mockRejectedValue(unexpectedError),
                    removeMany: vi.fn(),
                    removeByPrefix: vi.fn(),
                };
                const cache = new Cache({ adapter });

                const promise = cache.getOrPut(key, value);

                await expect(promise).rejects.toThrow(UnableToPutCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToPutCacheError when adapter put fails", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn(),
                    put: vi.fn().mockRejectedValue(unexpectedError),
                    removeMany: vi.fn(),
                    removeByPrefix: vi.fn(),
                };
                const cache = new Cache({ adapter });

                const promise = cache.put(key, value);

                await expect(promise).rejects.toThrow(UnableToPutCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToRemoveManyCacheError when adapter removeMany fails", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn(),
                    put: vi.fn(),
                    removeMany: vi.fn().mockRejectedValue(unexpectedError),
                    removeByPrefix: vi.fn(),
                };
                const cache = new Cache({ adapter });

                const promise = cache.removeMany(key);

                await expect(promise).rejects.toThrow(
                    UnableToRemoveManyCacheError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToRemoveByPrefixCacheError when adapter removeByPrefix fails", async () => {
                const adapter: ICacheAdapter = {
                    get: vi.fn(),
                    put: vi.fn(),
                    removeMany: vi.fn(),
                    removeByPrefix: vi.fn().mockRejectedValue(unexpectedError),
                };
                const cache = new Cache({ adapter });

                const promise = cache.clear();

                await expect(promise).rejects.toThrow(
                    UnableToRemoveByPrefixCacheError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });
    },
);
