import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import {
    UnableToGetCacheError,
    UnableToPutCacheError,
    UnableToRemoveByPrefixCacheError,
    UnableToRemoveManyCacheError,
} from "@/cache/contracts/_module-exports.js";
import { MemoryCacheAdapter } from "@/cache/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { Cache } from "@/cache/implementations/derivables/_module-exports.js";
import { cacheTestSuite } from "@/cache/implementations/test-utilities/_module-exports.js";
import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/_module-exports.js";
import { LockFactory } from "@/lock/implementations/derivables/_module-exports.js";
import { Lock } from "@/lock/implementations/derivables/lock-factory/lock.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";

describe("class: Cache", { tags: ["Memory", "Derivables", "Implementations", "Cache"] }, () => {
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

    describe("Lock usage:", () => {
        beforeEach(() => {
            vi.restoreAllMocks();
        });

        test("Should call LockFactory.create method when key is missing during getOrPut", async () => {
            const createSpy = vi.spyOn(LockFactory.prototype, "create");
            const cache = new Cache({
                adapter: new MemoryCacheAdapter(),
                lockFactory: new LockFactory({
                    adapter: new NoOpLockAdapter(),
                }),
            });
            const key = "a";
            const value = "value";

            await cache.getOrPut(key, () => value);

            expect(createSpy).toHaveBeenCalledExactlyOnceWith(key, {
                ttl: expect.any(TimeSpan) as TimeSpan,
            });
        });
        test("Should call Lock.acquire method when key is missing during getOrPut", async () => {
            const acquireSpy = vi.spyOn(Lock.prototype, "acquire");
            const cache = new Cache({
                adapter: new MemoryCacheAdapter(),
                lockFactory: new LockFactory({
                    adapter: new NoOpLockAdapter(),
                }),
            });
            const key = "a";
            const value = "value";

            await cache.getOrPut(key, () => value);

            expect(acquireSpy).toHaveBeenCalledOnce();
        });
    });

    describe("Unexpected adapter error handling:", () => {
        const unexpectedError = new Error("Unexpected adapter error");
        const key = "a";
        const value = "value";

        test("Should reject with UnableToGetCacheError when adapter get fails", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>().mockRejectedValue(unexpectedError),
                put: vi.fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>(),
                removeMany: vi.fn<(keys: Array<string>) => Promise<void>>(),
                removeByPrefix: vi.fn<(prefix: string) => Promise<void>>(),
            };
            const cache = new Cache({ adapter });

            const promise = cache.get(key);

            await expect(promise).rejects.toThrow(UnableToGetCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
        test("Should reject with UnableToGetCacheError when adapter get fails during getAndRemove", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>().mockRejectedValue(unexpectedError),
                put: vi.fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>(),
                removeMany: vi.fn<(keys: Array<string>) => Promise<void>>(),
                removeByPrefix: vi.fn<(prefix: string) => Promise<void>>(),
            };
            const cache = new Cache({ adapter });

            const promise = cache.getAndRemove(key);

            await expect(promise).rejects.toThrow(UnableToGetCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
        test("Should reject with UnableToPutCacheError when adapter put fails during getOrPut", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>().mockResolvedValue(null),
                put: vi
                    .fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>()
                    .mockRejectedValue(unexpectedError),
                removeMany: vi.fn<(keys: Array<string>) => Promise<void>>(),
                removeByPrefix: vi.fn<(prefix: string) => Promise<void>>(),
            };
            const cache = new Cache({ adapter });

            const promise = cache.getOrPut(key, value);

            await expect(promise).rejects.toThrow(UnableToPutCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
        test("Should reject with UnableToPutCacheError when adapter put fails", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>(),
                put: vi
                    .fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>()
                    .mockRejectedValue(unexpectedError),
                removeMany: vi.fn<(keys: Array<string>) => Promise<void>>(),
                removeByPrefix: vi.fn<(prefix: string) => Promise<void>>(),
            };
            const cache = new Cache({ adapter });

            const promise = cache.put(key, value);

            await expect(promise).rejects.toThrow(UnableToPutCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
        test("Should reject with UnableToRemoveManyCacheError when adapter removeMany fails", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>(),
                put: vi.fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>(),
                removeMany: vi
                    .fn<(keys: Array<string>) => Promise<void>>()
                    .mockRejectedValue(unexpectedError),
                removeByPrefix: vi.fn<(prefix: string) => Promise<void>>(),
            };
            const cache = new Cache({ adapter });

            const promise = cache.removeMany(key);

            await expect(promise).rejects.toThrow(UnableToRemoveManyCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
        test("Should reject with UnableToRemoveByPrefixCacheError when adapter removeByPrefix fails", async () => {
            const adapter: ICacheAdapter = {
                get: vi.fn<(key: string) => Promise<unknown>>(),
                put: vi.fn<(key: string, value: unknown, ttl: Date | null) => Promise<void>>(),
                removeMany: vi.fn<(keys: Array<string>) => Promise<void>>(),
                removeByPrefix: vi
                    .fn<(prefix: string) => Promise<void>>()
                    .mockRejectedValue(unexpectedError),
            };
            const cache = new Cache({ adapter });

            const promise = cache.clear();

            await expect(promise).rejects.toThrow(UnableToRemoveByPrefixCacheError);
            await expect(promise).rejects.toHaveProperty("cause", unexpectedError);
        });
    });
});
