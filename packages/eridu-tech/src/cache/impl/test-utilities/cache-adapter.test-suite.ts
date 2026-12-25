import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link cacheAdapterTestSuite} to register the shared `vitest` tests for a custom {@link ICacheAdapter} implementation.
 */
export type CacheAdapterTestSuiteSettings = {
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
     * Hook registration function used to prepare the adapter before every test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates a fresh adapter instance before every test.
     */
    createAdapter: () => Promisable<ICacheAdapter>;

    /**
     * Set to `true` when the adapter implements the optional
     * {@link ICacheAdapter.getAndRemove | `getAndRemove`} method, so its tests
     * run instead of being skipped.
     *
     * @default false
     */
    includeGetAndRemove?: boolean;

    /**
     * Set to `true` when the adapter implements the optional
     * {@link ICacheAdapter.getOrPut | `getOrPut`} method, so its tests run
     * instead of being skipped.
     *
     * @default false
     */
    includeGetOrPut?: boolean;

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
 * The `cacheAdapterTestSuite` function simplifies the process of testing your custom implementation of {@link ICacheAdapter | `ICacheAdapter`} with `vitest`.
 */
export function cacheAdapterTestSuite(settings: CacheAdapterTestSuiteSettings): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
        includeGetAndRemove = false,
        includeGetOrPut = false,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let adapter: ICacheAdapter<string | number>;
    beforeEach_(async () => {
        adapter = (await createAdapter()) as ICacheAdapter<string | number>;
    });

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    const TTL = TimeSpan.fromMilliseconds(100);
    describe("ICacheAdapter tests:", () => {
        describe("method: get", () => {
            test("Should return the value when key exists", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(1);
            });
            test("Should return null when keys doesnt exists", async () => {
                expect(await adapter.get("a")).toBeNull();
            });
            test("Should return null when key is experied", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, TTL.toEndDate());
                await delayWithBuffer(TTL);
                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe.skipIf(!includeGetAndRemove)("method: getAndRemove", () => {
            test("Should return value when key exists", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.getAndRemove?.("a")).toBe(1);
            });
            test("Should return null when key doesnt exists", async () => {
                expect(await adapter.getAndRemove?.("a")).toBeNull();
            });
            test("Should return null when key is expired", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, TTL.toEndDate());
                await delayWithBuffer(TTL);
                expect(await adapter.getAndRemove?.("a")).toBeNull();
            });
            test("Should persist removal when key exists", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                await adapter.getAndRemove?.("a");
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe.skipIf(!includeGetOrPut)("method: getOrPut", () => {
            describe("method: getOrPut", () => {
                test("Should return value to add when key does not exists", async () => {
                    const key = "a";

                    const valueToAdd = -1;
                    const result = await adapter.getOrPut?.(key, valueToAdd, null);

                    expect(result).toBe(valueToAdd);
                });
                test("Should persist value when key does not exists", async () => {
                    const key = "a";

                    const valueToAdd = -1;
                    await adapter.getOrPut?.(key, valueToAdd, null);

                    const result = await adapter.get(key);
                    expect(result).toBe(valueToAdd);
                });
                test(
                    "Should return value to add when key is expired",
                    { tags: ["Flaky"] },
                    async () => {
                        const key = "a";
                        await adapter.put(key, 1, TTL.toEndDate());
                        await delayWithBuffer(TTL);

                        const valueToAdd = -1;
                        const result = await adapter.getOrPut?.(key, valueToAdd, null);

                        expect(result).toBe(valueToAdd);
                    },
                );
                test("Should persist value when key is expired", { tags: ["Flaky"] }, async () => {
                    const key = "a";
                    await adapter.put(key, 1, TTL.toEndDate());
                    await delayWithBuffer(TTL);

                    const valueToAdd = -1;
                    await adapter.getOrPut?.(key, valueToAdd, null);

                    const result = await adapter.get(key);
                    expect(result).toBe(valueToAdd);
                });
                test("Should return value when key exists", async () => {
                    const key = "a";

                    const value = 1;
                    await adapter.put(key, value, null);

                    const valueToAdd = -1;
                    const result = await adapter.getOrPut?.(key, valueToAdd, null);

                    expect(result).toBe(value);
                });
                test("Should not persist value when key exists", async () => {
                    const key = "a";

                    const value = 1;
                    await adapter.put(key, value, null);

                    const valueToAdd = -1;
                    await adapter.getOrPut?.(key, valueToAdd, null);

                    const result = await adapter.get(key);
                    expect(result).toBe(value);
                });
                test("Should return value when key is unexpired", async () => {
                    const key = "a";
                    const longTtl = TimeSpan.fromMinutes(5);

                    const value = 1;
                    await adapter.put(key, value, longTtl.toEndDate());

                    const valueToAdd = -1;
                    const result = await adapter.getOrPut?.(key, valueToAdd, null);

                    expect(result).toBe(value);
                });
                test("Should not persist when key is unexpired", async () => {
                    const key = "a";
                    const longTtl = TimeSpan.fromMinutes(5);

                    const value = 1;
                    await adapter.put(key, value, longTtl.toEndDate());

                    const valueToAdd = -1;
                    await adapter.getOrPut?.(key, valueToAdd, null);

                    const result = await adapter.get(key);
                    expect(result).toBe(value);
                });
            });
        });
        describe("method: put", () => {
            test("Should persist value when key exist", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should persist values when key doesnt exist", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should persist values when key is expired", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", 1, TTL.toEndDate());
                await delayWithBuffer(TTL);
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should replace the ttl value", { tags: ["Flaky"] }, async () => {
                const ttlA = TimeSpan.fromMilliseconds(100);
                await adapter.put("a", 1, ttlA.toEndDate());
                await delayWithBuffer(TTL.divide(2));
                const ttlB = TimeSpan.fromMilliseconds(50);
                await adapter.put("a", -1, ttlB.toEndDate());
                await delayWithBuffer(ttlB);
                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe("method: removeMany", () => {
            test(
                "Should persist removal of the keys that exists",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.put("a", 1, null);
                    await adapter.put("b", 2, null);
                    await adapter.put("c", 3, null);
                    await delayWithBuffer(TTL.divide(2));

                    await adapter.removeMany(["a", "b"]);
                    await delayWithBuffer(TTL.divide(2));

                    const result = [
                        await adapter.get("a"),
                        await adapter.get("b"),
                        await adapter.get("c"),
                    ];
                    expect(result).toEqual([null, null, 3]);
                },
            );
        });
        describe("method: removeByPrefix", () => {
            test(
                `Should remove all keys that start with prefix "cache"`,
                { tags: ["Flaky"] },
                async () => {
                    await adapter.put("cache/a", 1, null);
                    await adapter.put("cache/b", 2, null);
                    await adapter.put("c", 3, null);
                    await delayWithBuffer(TTL.divide(2));
                    await adapter.removeByPrefix("cache");
                    await delayWithBuffer(TTL.divide(2));
                    const result = [
                        await adapter.get("cache/a"),
                        await adapter.get("cache/b"),
                        await adapter.get("c"),
                    ];
                    expect(result).toEqual([null, null, 3]);
                },
            );
            test(
                "Should remove all keys when prefix is empty string",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.put("cache/a", 1, null);
                    await adapter.put("cache/b", 2, null);
                    await adapter.put("c", 3, null);
                    await delayWithBuffer(TTL.divide(2));
                    await adapter.removeByPrefix("");
                    await delayWithBuffer(TTL.divide(2));
                    expect([
                        await adapter.get("cache/a"),
                        await adapter.get("cache/b"),
                        await adapter.get("c"),
                    ]).toEqual([null, null, null]);
                },
            );
        });
    });
}
