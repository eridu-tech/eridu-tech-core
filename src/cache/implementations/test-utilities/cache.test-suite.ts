/**
 * @module Cache
 */

import { KeyNotFoundCacheError } from "@/cache/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { delay, ValidationError } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vitest";

import type { ICache } from "@/cache/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/cache/test-utilities"`
 * @group TestUtilities
 */
export type CacheTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createCache: () => Promisable<ICache>;

    /**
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
 *
 * IMPORT_PATH: `"eridu-tech/cache/test-utilities"`
 * @group TestUtilities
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
    let cache: ICache<number>;
    beforeEach_(async () => {
        cache = await createCache();
    });

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    function createSchema<TValue>(
        check: (value: unknown) => boolean,
    ): StandardSchemaV1<TValue> {
        return {
            "~standard": {
                version: 1,
                vendor: "test",
                validate: (value) =>
                    check(value)
                        ? { value: value as TValue }
                        : { issues: [{ message: "Invalid value" }] },
            },
        };
    }

    const TTL = TimeSpan.fromMilliseconds(50);
    const LONG_TTL = TimeSpan.fromMinutes(5);

    describe("ICache tests:", () => {
        describe("method: exists", () => {
            test("Should return false when key does not exists", async () => {
                const key = "a";

                const result = await cache.exists(key);

                expect(result).toBe(false);
            });
            test("Should return false when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.exists(key);

                expect(result).toBe(false);
            });
            test("Should return true when key exists", async () => {
                const key = "a";

                await cache.put(key, 1);

                const result = await cache.exists(key);

                expect(result).toBe(true);
            });
            test("Should return true when key is unexpired", async () => {
                const key = "a";

                await cache.put(key, 1, LONG_TTL);

                const result = await cache.exists(key);

                expect(result).toBe(true);
            });
        });
        describe("method: missing", () => {
            test("Should return true when key does not exists", async () => {
                const key = "a";

                const result = await cache.missing(key);

                expect(result).toBe(true);
            });
            test("Should return true when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.missing(key);

                expect(result).toBe(true);
            });
            test("Should return false when key exists", async () => {
                const key = "a";

                await cache.put(key, 1);

                const result = await cache.missing(key);

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpired", async () => {
                const key = "a";

                await cache.put(key, 1, LONG_TTL);

                const result = await cache.missing(key);

                expect(result).toBe(false);
            });
        });
        describe("method: get", () => {
            test("Should return null when key does not exists", async () => {
                const key = "a";

                const result = await cache.get(key);

                expect(result).toBeNull();
            });
            test("Should return null when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.get(key);

                expect(result).toBeNull();
            });
            test("Should return value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const result = await cache.get(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.get(key);

                expect(result).toBe(value);
            });
        });
        describe("method: getOrFail", () => {
            test("Should throw KeyNotFoundCacheError when key does not exists", async () => {
                const key = "a";

                const result = cache.getOrFail(key);

                await expect(result).rejects.toThrow(KeyNotFoundCacheError);
            });
            test("Should throw KeyNotFoundCacheError when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = cache.getOrFail(key);

                await expect(result).rejects.toThrow(KeyNotFoundCacheError);
            });
            test("Should return value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const result = await cache.getOrFail(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.getOrFail(key);

                expect(result).toBe(value);
            });
        });
        describe("method: getOr", () => {
            test("Should return default value when key does not exists", async () => {
                const key = "a";

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(defaultValue);
            });
            test("Should return default value when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(defaultValue);
            });
            test("Should return value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const defaultValue = -1;
                const result = await cache.getOr(key, defaultValue);

                expect(result).toBe(value);
            });
        });
        describe("method: getAndRemove", () => {
            test("Should return null when key does not exists", async () => {
                const key = "a";

                const result = await cache.getAndRemove(key);

                expect(result).toBeNull();
            });
            test("Should return null when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const result = await cache.getAndRemove(key);

                expect(result).toBeNull();
            });
            test("Should return value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const result = await cache.getAndRemove(key);

                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const result = await cache.getAndRemove(key);

                expect(result).toBe(value);
            });
            test("Should remove key when exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                await cache.getAndRemove(key);

                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should remove key when is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                await cache.getAndRemove(key);

                const result = await cache.get(key);
                expect(result).toBeNull();
            });
        });
        describe("method: getOrPut", () => {
            test("Should return value to add when key does not exists", async () => {
                const key = "a";

                const valueToAdd = -1;
                const value = await cache.getOrPut(key, valueToAdd);

                expect(value).toBe(valueToAdd);
            });
            test("Should persist value when key does not exists", async () => {
                const key = "a";

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(valueToAdd);
            });
            test("Should return value to add when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const valueToAdd = -1;
                const result = await cache.getOrPut(key, valueToAdd);

                expect(result).toBe(valueToAdd);
            });
            test("Should persist value when key is expired", async () => {
                const key = "a";
                await cache.put(key, 1, TTL);
                await delayWithBuffer(TTL);

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(valueToAdd);
            });
            test("Should return value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const valueToAdd = -1;
                const result = await cache.getOrPut(key, valueToAdd);

                expect(result).toBe(value);
            });
            test("Should not persist value when key exists", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value);

                const valueToAdd = -1;
                await cache.getOrPut(key, valueToAdd);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
            test("Should return value when key is unexpired", async () => {
                const key = "a";

                const value = 1;
                await cache.put(key, value, LONG_TTL);

                const valueToAdd = -1;
                const result = await cache.getOrPut(key, valueToAdd);

                expect(result).toBe(value);
            });
            test("Should not persist when key is unexpired", async () => {
                const key = "a";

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
                const key = "a";
                const value1 = 1;
                await cache.put(key, value1);

                const value2 = 2;
                await cache.put(key, value2);

                const result = await cache.get(key);
                expect(result).toBe(value2);
            });
            test("Should persist ttl when key exists", async () => {
                const key = "a";
                const value1 = 1;
                await cache.put(key, value1);

                const value2 = 2;
                await cache.put(key, value2, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should persist value when key is unexpired", async () => {
                const key = "a";
                const value1 = 1;
                await cache.put(key, value1, LONG_TTL);

                const value2 = 2;
                await cache.put(key, value2);

                const result = await cache.get(key);
                expect(result).toBe(value2);
            });
            test("Should persist ttl when key is unexpired", async () => {
                const key = "a";
                const value1 = 1;
                await cache.put(key, value1, LONG_TTL);

                const value2 = 2;
                await cache.put(key, value2, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should persist value when key does not exist", async () => {
                const key = "a";

                const value = 2;
                await cache.put(key, value);

                const result = await cache.get(key);
                expect(result).toBe(value);
            });
            test("Should persist ttl when key does not exist", async () => {
                const key = "a";

                const value = 2;
                await cache.put(key, value, TTL);

                await delayWithBuffer(TTL);
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
        });
        describe("method: removeMany", () => {
            test("Should persist removal when one key exists", async () => {
                const keyA = "a";
                const keyB = "b";
                const keyC = "c";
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
        describe("method: withSchema", () => {
            const numberSchema = createSchema<number>(
                (value) => typeof value === "number",
            );
            const largeNumberSchema = createSchema<number>(
                (value) => typeof value === "number" && value >= 100,
            );
            const stringSchema = createSchema<string>(
                (value) => typeof value === "string",
            );

            test("Should store and return values that pass validation", async () => {
                const key = "a";
                const value = 100;
                const schemaCache = cache.withSchema(numberSchema);

                await schemaCache.put(key, value);

                const result = await schemaCache.get(key);
                expect(result).toBe(value);
            });
            test("Should throw ValidationError when storing an invalid value", async () => {
                const key = "a";
                const value = 1;
                const schemaCache = cache.withSchema(largeNumberSchema);

                await expect(schemaCache.put(key, value)).rejects.toThrow(
                    ValidationError,
                );
                const result = await cache.get(key);
                expect(result).toBeNull();
            });
            test("Should throw ValidationError when reading an invalid value", async () => {
                const key = "a";
                await cache.put(key, 1);
                const schemaCache = cache.withSchema(stringSchema);

                await expect(schemaCache.get(key)).rejects.toThrow(
                    ValidationError,
                );
            });
            test("Should skip output validation when shouldValidateOutput is false", async () => {
                const key = "a";
                await cache.put(key, 1);
                const schemaCache = cache.withSchema(stringSchema, {
                    shouldValidateOutput: false,
                });

                const result = await schemaCache.get(key);
                expect(result).toBe(1);
            });
        });
    });
}
