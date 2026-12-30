import { z } from "zod";

import { cacheToken, KeyNotFoundCacheError } from "@/cache/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay, ValidationError } from "@/utilities/impl/core/_module-exports.js";

import type { ICache } from "@/cache/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link cacheTestSuite} to register the shared `vitest` tests for a custom {@link ICache} implementation.
 */
export type CacheTestSuiteSettings = {
    /**
     * Assertion function used by the generated tests.
     */
    expect: ExpectStatic;
    /**
     * Test registration function used to declare individual test cases.
     */
    test: TestAPI;
    /**
     * Suite registration function used to group related test cases.
     */
    describe: SuiteAPI;
    /**
     * Hook registration function used to prepare the cache before every test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates a fresh cache instance before every test.
     */
    createCache: () => Promisable<ICache>;

    /**
     * Extra time added to TTL related delays so timing differences do not cause flaky failures.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMilliseconds(10)
     * ```
     */
    delayBuffer?: ITimeSpan;
};

/**
 * The `cacheTestSuite` function simplifies the process of testing your custom implementation of {@link ICache | `ICache`} with `vitest`.
 */
export function cacheTestSuite(settings: CacheTestSuiteSettings): void {
    const {
        expect,
        test,
        createCache,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let cache: ICache;
    beforeEach_(async () => {
        cache = await createCache();
    });

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    const TTL = TimeSpan.fromMilliseconds(50);
    const LONG_TTL = TimeSpan.fromMinutes(5);

    describe("ICache tests:", () => {
        describe("method: exists", () => {
            test("Should return false when key does not exists", async () => {
                const key = cacheToken("a");

                const result = await cache.exists(key);

                expect(result).toBe(false);
            });
            test("Should return false when key is expired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.exists(key);

                expect(result).toBe(false);
            });
            test("Should return true when key exists", async () => {
                const key = cacheToken("a");

                await cache.put(key, 1);

                const result = await cache.exists(key);

                expect(result).toBe(true);
            });
            test("Should return true when key is unexpired", async () => {
                const key = cacheToken("a");

                await cache.put(key, 1, LONG_TTL);

                const result = await cache.exists(key);

                expect(result).toBe(true);
            });
        });
        describe("method: missing", () => {
            test("Should return true when key does not exists", async () => {
                const key = cacheToken("a");

                const result = await cache.missing(key);

                expect(result).toBe(true);
            });
            test("Should return true when key is expired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.missing(key);

                expect(result).toBe(true);
            });
            test("Should return false when key exists", async () => {
                const key = cacheToken("a");

                await cache.put(key, 1);

                const result = await cache.missing(key);

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpired", async () => {
                const key = cacheToken("a");

                await cache.put(key, 1, LONG_TTL);

                const result = await cache.missing(key);

                expect(result).toBe(false);
            });
        });
        describe("method: get", () => {
            test("Should return null when key does not exists", async () => {
                const key = cacheToken("a");

                const result = await cache.get(key);

                expect(result).toBeNull();
            });
            test("Should return null when key is expired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.get(key);

                expect(result).toBeNull();
            });
            test("Should return value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const result = await cache.get(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.get(key);

                expect(result).toBe(value);
            });
        });
        describe("method: getOrFail", () => {
            test("Should throw KeyNotFoundCacheError when key does not exists", async () => {
                const key = cacheToken("a");

                const result = cache.getOrFail(key);

                await expect(result).rejects.toThrow(KeyNotFoundCacheError);
            });
            test(
                "Should throw KeyNotFoundCacheError when key is expired",
                { tags: ["Flaky"] },
                async () => {
                    const key = cacheToken("a");
                    await cache.put(key, 1, TTL);
                    await delayWithBuffer(TTL);

                    const result = cache.getOrFail(key);

                    await expect(result).rejects.toThrow(KeyNotFoundCacheError);
                },
            );
            test("Should return value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const result = await cache.getOrFail(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.getOrFail(key);

                expect(result).toBe(value);
            });
        });
        describe("method: getOr", () => {
            test("Should return default value when key does not exists", async () => {
                const key = cacheToken("a");

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(defaultValue);
            });
            test(
                "Should return default value when key is expired",
                { tags: ["Flaky"] },
                async () => {
                    const key = cacheToken("a");
                    await cache.put(key, 1, TTL);
                    await delayWithBuffer(TTL);

                    const defaultValue = -1;
                    const result = await cache.getOr(key, defaultValue);

                    expect(result).toBe(defaultValue);
                },
            );
            test("Should return value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(value);
            });
        });
        describe("method: getAndRemove", () => {
            test("Should return null when key does not exists", async () => {
                const key = cacheToken("a");

                const result = await cache.getAndRemove(key);

                expect(result).toBeNull();
            });
            test("Should return null when key is expired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.getAndRemove(key);

                expect(result).toBeNull();
            });
            test("Should return value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const result = await cache.getAndRemove(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.getAndRemove(key);

                expect(result).toBe(value);
            });
            test("Should remove key when exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                await cache.getAndRemove(key);

                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should remove key when is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                await cache.getAndRemove(key);

                const result = await cache.get(key);
                expect(result).toBeNull();
            });
        });
        describe("method: getOrPut", () => {
            test("Should return value to add when key does not exists", async () => {
                const key = cacheToken("a");

                const valueToAdd = -1;
                const value = await cache.getOrPut(key, valueToAdd);

                expect(value).toBe(valueToAdd);
            });
            test("Should persist value when key does not exists", async () => {
                const key = cacheToken("a");

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(valueToAdd);
            });
            test(
                "Should return value to add when key is expired",
                { tags: ["Flaky"] },
                async () => {
                    const key = cacheToken("a");
                    await cache.put(key, 1, TTL);
                    await delayWithBuffer(TTL);

                    const valueToAdd = -1;
                    const result = await cache.getOrPut(key, valueToAdd);

                    expect(result).toBe(valueToAdd);
                },
            );
            test("Should persist value when key is expired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(valueToAdd);
            });
            test("Should return value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const valueToAdd = -1;
                const result = await cache.getOrPut(key, valueToAdd);

                expect(result).toBe(value);
            });
            test("Should not persist value when key exists", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value);

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const valueToAdd = -1;
                const result = await cache.getOrPut(key, valueToAdd);

                expect(result).toBe(value);
            });
            test("Should not persist when key is unexpired", async () => {
                const key = cacheToken("a");

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
        });
        describe("method: put", () => {
            test("Should persist value when key exists", async () => {
                const key = cacheToken("a");
                const value1 = 1;
                await cache.put(key, value1);

                const value2 = 2;
                await cache.put(key, value2);

                const result = await cache.get(key);
                expect(result).toBe(value2);
            });
            test("Should persist ttl when key exists", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                const value1 = 1;
                await cache.put(key, value1);

                const value2 = 2;
                await cache.put(key, value2, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should persist value when key is unexpired", async () => {
                const key = cacheToken("a");
                const value1 = 1;
                await cache.put(key, value1, LONG_TTL);

                const value2 = 2;
                await cache.put(key, value2);

                const result = await cache.get(key);
                expect(result).toBe(value2);
            });
            test("Should persist ttl when key is unexpired", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");
                const value1 = 1;
                await cache.put(key, value1, LONG_TTL);

                const value2 = 2;
                await cache.put(key, value2, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should persist value when key does not exist", async () => {
                const key = cacheToken("a");

                const value = 2;
                await cache.put(key, value);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
            test("Should persist ttl when key does not exist", { tags: ["Flaky"] }, async () => {
                const key = cacheToken("a");

                const value = 2;
                await cache.put(key, value, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
        });
        describe("method: removeMany", () => {
            test("Should persist removal when one key exists", { tags: ["Flaky"] }, async () => {
                const keyA = cacheToken("a");
                const keyB = cacheToken("b");
                const keyC = cacheToken("c");
                await cache.put(keyA, 1, TTL);
                await delayWithBuffer(TTL);

                await cache.put(keyC, 2);
                await cache.removeMany([keyA, keyB, keyC]);

                const resultA = await cache.get(keyA);
                expect(resultA).toBeNull();
                const resultB = await cache.get(keyB);
                expect(resultB).toBeNull();
                const resultC = await cache.get(keyC);
                expect(resultC).toBeNull();
            });
        });
        describe("CacheToken schema validation", () => {
            const numberSchema = z.number();
            const largeNumberSchema = z.number().min(100);

            test("Should store and return values that pass validation", async () => {
                const key = cacheToken<number>("a", {
                    schema: numberSchema,
                });
                const value = 100;

                await cache.put(key, value);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
            test("Should throw ValidationError when reading an invalid value", async () => {
                const key = cacheToken<number>("a", {
                    schema: largeNumberSchema,
                });
                await cache.put(key, 1);

                await expect(cache.get(key)).rejects.toThrow(ValidationError);
            });
        });
    });
}
