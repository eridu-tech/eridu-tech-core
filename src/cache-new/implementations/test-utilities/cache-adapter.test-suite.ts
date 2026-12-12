/**
 * @module Cache
 */

import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { delay } from "@/utilities/_module-exports.js";

import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vitest";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/cache/test-utilities"`
 * @group TestUtilities
 */
export type CacheAdapterTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createAdapter: () => Promisable<ICacheAdapter>;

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
 * The `cacheAdapterTestSuite` function simplifies the process of testing your custom implementation of {@link ICacheAdapter | `ICacheAdapter`} with `vitest`.
 *
 * IMPORT_PATH: `"eridu-tech/cache/test-utilities"`
 * @group TestUtilities
 */
export function cacheAdapterTestSuite(
    settings: CacheAdapterTestSuiteSettings,
): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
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
            test("Should return the value when key exists", async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(1);
            });
            test("Should return null when keys doesnt exists", async () => {
                expect(await adapter.get("a")).toBeNull();
            });
            test("Should return null when key is experied", async () => {
                await adapter.put("a", 1, TTL.toEndDate());
                await delayWithBuffer(TTL);
                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe("method: put", () => {
            test("Should persist value when key exist", async () => {
                await adapter.put("a", 1, null);
                await delayWithBuffer(TTL.divide(2));
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should persist values when key doesnt exist", async () => {
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should persist values when key is expired", async () => {
                await adapter.put("a", 1, TTL.toEndDate());
                await delayWithBuffer(TTL);
                await adapter.put("a", -1, null);
                await delayWithBuffer(TTL.divide(2));
                expect(await adapter.get("a")).toBe(-1);
            });
            test("Should replace the ttl value", async () => {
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
            test("Should persist removal of the keys that exists", async () => {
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
            });
        });
        describe("method: removeByPrefix", () => {
            test(`Should remove all keys that start with prefix "cache"`, async () => {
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
            });
            test("Should remove all keys when prefix is empty string", async () => {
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
            });
        });
    });
}
