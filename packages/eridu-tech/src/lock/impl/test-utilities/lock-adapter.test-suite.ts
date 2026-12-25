import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ILockAdapter, ILockAdapterState } from "@/lock/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings that {@link lockAdapterTestSuite} uses to register and run the adapter tests.
 * The `expect`, `test`, `describe`, and `beforeEach` fields are the test runner APIs injected into the suite.
 */
export type LockAdapterTestSuiteSettings = {
    /**
     * Assertion API used by the test suite.
     */
    expect: ExpectStatic;
    /**
     * Function used to register each test case.
     */
    test: TestAPI;
    /**
     * Function used to register each test group.
     */
    describe: SuiteAPI;
    /**
     * Hook function used to register the setup callback that calls {@link LockAdapterTestSuiteSettings.createAdapter} before each test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates the adapter that is tested.
     * The function is called before each test, and the returned adapter is reused for the assertions of that test. It may return a promise.
     */
    createAdapter: () => Promisable<ILockAdapter>;

    /**
     * Extra time added to every TTL based wait performed by the suite.
     * The suite waits for a TTL plus this buffer so that expired locks are reliably observed before an assertion runs.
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
 * The `lockAdapterTestSuite` function simplifies the process of testing your custom implementation of {@link ILockAdapter | `ILockAdapter`} with `vitest`.
 */
export function lockAdapterTestSuite(settings: LockAdapterTestSuiteSettings): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let adapter: ILockAdapter;

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    describe("ILockAdapter tests:", () => {
        beforeEach_(async () => {
            adapter = await createAdapter();
        });
        describe("method: acquire", () => {
            test("Should return true when key doesnt exists", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = null;

                const result = await adapter.acquire(key, lockId, ttl);

                expect(result).toBe(true);
            });
            test("Should return true when key is expired", { tags: ["Flaky"] }, async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);

                await adapter.acquire(key, lockId, ttl.toEndDate());
                await delayWithBuffer(ttl);

                const result = await adapter.acquire(key, lockId, null);
                expect(result).toBe(true);
            });
            test("Should return true when key is unexpireable and acquired by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = null;

                await adapter.acquire(key, lockId, ttl);
                const result = await adapter.acquire(key, lockId, ttl);

                expect(result).toBe(true);
            });
            test("Should return true when key is unexpired and acquired by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId, ttl.toEndDate(currentDate));
                const result = await adapter.acquire(key, lockId, ttl.toEndDate(currentDate));

                expect(result).toBe(true);
            });
            test("Should return false when key is unexpireable and acquired by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;

                await adapter.acquire(key, lockId1, ttl);
                const lockId2 = "c";
                const result = await adapter.acquire(key, lockId2, ttl);

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpired and acquired by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));
                const lockId2 = "c";
                const result = await adapter.acquire(key, lockId2, ttl.toEndDate(currentDate));

                expect(result).toBe(false);
            });
        });
        describe("method: release", () => {
            test("Should return false when key doesnt exists", async () => {
                const key = "a";
                const lockId = "b";

                const result = await adapter.release(key, lockId);

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpireable and released by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;
                await adapter.acquire(key, lockId1, ttl);

                const lockId2 = "c";
                const result = await adapter.release(key, lockId2);

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpired and released by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                await adapter.acquire(key, lockId1, ttl.toEndDate());

                const lockId2 = "c";
                const result = await adapter.release(key, lockId2);

                expect(result).toBe(false);
            });
            test(
                "Should return false when key is expired and released by different lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId1 = "b";
                    const ttl = TimeSpan.fromMilliseconds(50);
                    await adapter.acquire(key, lockId1, ttl.toEndDate());
                    await delayWithBuffer(ttl);

                    const lockId2 = "c";
                    const result = await adapter.release(key, lockId2);

                    expect(result).toBe(false);
                },
            );
            test(
                "Should return false when key is expired and released by same lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId = "b";
                    const ttl = TimeSpan.fromMilliseconds(50);
                    await adapter.acquire(key, lockId, ttl.toEndDate());
                    await delayWithBuffer(ttl);

                    const result = await adapter.release(key, lockId);

                    expect(result).toBe(false);
                },
            );
            test("Should return true when key is unexpireable and released by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = null;
                await adapter.acquire(key, lockId, ttl);

                const result = await adapter.release(key, lockId);

                expect(result).toBe(true);
            });
            test("Should return true when key is unexpired and released by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                await adapter.acquire(key, lockId, ttl.toEndDate());

                const result = await adapter.release(key, lockId);

                expect(result).toBe(true);
            });
            test("Should not be reacquirable when key is unexpireable and released by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;
                await adapter.acquire(key, lockId1, ttl);
                const lockId2 = "c";

                await adapter.release(key, lockId2);
                const result = await adapter.acquire(key, lockId2, ttl);

                expect(result).toBe(false);
            });
            test("Should not be reacquirable when key is unexpired and released by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));

                const lockId2 = "c";
                await adapter.release(key, lockId2);
                const result = await adapter.acquire(key, lockId2, ttl.toEndDate(currentDate));

                expect(result).toBe(false);
            });
            test("Should be reacquirable when key is unexpireable and released by same lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;
                await adapter.acquire(key, lockId1, ttl);
                await adapter.release(key, lockId1);

                const lockId2 = "c";
                const result = await adapter.acquire(key, lockId2, ttl);

                expect(result).toBe(true);
            });
            test("Should be reacquirable when key is unexpired and released by same lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));
                await adapter.release(key, lockId1);

                const lockId2 = "c";
                const result = await adapter.acquire(key, lockId2, ttl.toEndDate(currentDate));

                expect(result).toBe(true);
            });
        });
        describe("method: forceRelease", () => {
            test("Should return false when key doesnt exists", async () => {
                const key = "a";

                const result = await adapter.forceRelease(key);

                expect(result).toBe(false);
            });
            test("Should return false when key is expired", { tags: ["Flaky"] }, async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);

                await adapter.acquire(key, lockId, ttl.toEndDate());
                await delayWithBuffer(ttl);

                const result = await adapter.forceRelease(key);

                expect(result).toBe(false);
            });
            test("Should return true when key is uenxpired", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);

                await adapter.acquire(key, lockId, ttl.toEndDate());

                const result = await adapter.forceRelease(key);

                expect(result).toBe(true);
            });
            test("Should return true when key is unexpireable", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = null;

                await adapter.acquire(key, lockId, ttl);

                const result = await adapter.forceRelease(key);

                expect(result).toBe(true);
            });
            test("Should be reacquirable when force released", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;
                await adapter.acquire(key, lockId1, ttl);

                await adapter.forceRelease(key);

                const lockId2 = "c";
                const result = await adapter.acquire(key, lockId2, ttl);
                expect(result).toBe(true);
            });
            test(
                "Should return false when key expires exactly now",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId = "b";

                    const ttl = TimeSpan.fromMilliseconds(50);

                    await adapter.acquire(key, lockId, ttl.toEndDate());

                    await delayWithBuffer(ttl);

                    const result = await adapter.forceRelease(key);

                    expect(result).toBe(false);
                },
            );
        });
        describe("method: refresh", () => {
            test("Should return false when key doesnt exists", async () => {
                const key = "a";
                const lockId = "b";

                const newTtl = TimeSpan.fromMinutes(1);
                const result = await adapter.refresh(key, lockId, newTtl.toEndDate());

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpireable and refreshed by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = null;
                await adapter.acquire(key, lockId1, ttl);

                const newTtl = TimeSpan.fromMinutes(1);
                const lockId2 = "c";
                const result = await adapter.refresh(key, lockId2, newTtl.toEndDate());

                expect(result).toBe(false);
            });
            test("Should return false when key is unexpired and refreshed by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));

                const newTtl = TimeSpan.fromMinutes(1);
                const lockId2 = "c";
                const result = await adapter.refresh(key, lockId2, newTtl.toEndDate(currentDate));

                expect(result).toBe(false);
            });
            test(
                "Should return false when key is expired and refreshed by different lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId1 = "b";
                    const ttl = TimeSpan.fromMilliseconds(50);
                    const currentDate = new Date();

                    await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));
                    await delayWithBuffer(ttl);

                    const newTtl = TimeSpan.fromMinutes(1);
                    const lockId2 = "c";
                    const result = await adapter.refresh(
                        key,
                        lockId2,
                        newTtl.toEndDate(currentDate),
                    );

                    expect(result).toBe(false);
                },
            );
            test(
                "Should return false when key is expired and refreshed by same lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId = "b";
                    const ttl = TimeSpan.fromMilliseconds(50);
                    const currentDate = new Date();

                    await adapter.acquire(key, lockId, ttl.toEndDate(currentDate));
                    await delayWithBuffer(ttl);

                    const newTtl = TimeSpan.fromMinutes(1);
                    const result = await adapter.refresh(
                        key,
                        lockId,
                        newTtl.toEndDate(currentDate),
                    );

                    expect(result).toBe(false);
                },
            );
            test("Should return false when key is unexpireable and refreshed by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = null;
                await adapter.acquire(key, lockId, ttl);

                const newTtl = TimeSpan.fromMinutes(1);
                const result = await adapter.refresh(key, lockId, newTtl.toEndDate());

                expect(result).toBe(false);
            });
            test("Should return true when key is unexpired and refreshed by same lock-id", async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                const currentDate = new Date();

                await adapter.acquire(key, lockId, ttl.toEndDate(currentDate));

                const newTtl = TimeSpan.fromMinutes(1);
                const result = await adapter.refresh(key, lockId, newTtl.toEndDate(currentDate));

                expect(result).toBe(true);
            });
            test(
                "Should not update expiration when key is unexpireable and refreshed by same lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId1 = "b";
                    const ttl = null;
                    await adapter.acquire(key, lockId1, ttl);

                    const newTtl = TimeSpan.fromMilliseconds(50);
                    await adapter.refresh(key, lockId1, newTtl.toEndDate());
                    await delayWithBuffer(newTtl);
                    const lockId2 = "a";
                    const result = await adapter.acquire(key, lockId2, ttl);

                    expect(result).toBe(false);
                },
            );
            test(
                "Should update expiration when key is unexpired and refreshed by same lock-id",
                { tags: ["Flaky"] },
                async () => {
                    const key = "a";
                    const lockId1 = "b";
                    const ttl = TimeSpan.fromMilliseconds(50);
                    const currentDate = new Date();

                    await adapter.acquire(key, lockId1, ttl.toEndDate(currentDate));

                    const newTtl = TimeSpan.fromMilliseconds(100);
                    await adapter.refresh(key, lockId1, newTtl.toEndDate(currentDate));
                    await delayWithBuffer(newTtl.divide(2));

                    const lockId2 = "c";
                    const result1 = await adapter.acquire(key, lockId2, ttl.toEndDate(currentDate));
                    expect(result1).toBe(false);

                    await delayWithBuffer(newTtl.divide(2));
                    const result2 = await adapter.acquire(key, lockId2, ttl.toEndDate());
                    expect(result2).toBe(true);
                },
            );
            test("Should not update expiration when key is unexpired and refreshed by different lock-id", async () => {
                const key = "a";
                const lockId1 = "b";
                const currentDate = new Date();

                const ttl = TimeSpan.fromMilliseconds(100);
                const originalExpiration = ttl.toEndDate(currentDate);

                await adapter.acquire(key, lockId1, originalExpiration);

                const lockId2 = "c";
                const newExpiration = TimeSpan.fromSeconds(10).toEndDate(currentDate);

                const result = await adapter.refresh(key, lockId2, newExpiration);

                expect(result).toBe(false);

                const state = await adapter.getState(key);

                expect(state).not.toBeNull();
                expect(state?.owner).toBe(lockId1);
                expect(state?.expiration?.getTime()).toBe(originalExpiration.getTime());
            });
        });
        describe("method: getState", () => {
            test("Should return null when key doesnt exists", async () => {
                const key = "a";

                const lockData = await adapter.getState(key);

                expect(lockData).toBeNull();
            });
            test("Should return null when lock is expired", { tags: ["Flaky"] }, async () => {
                const key = "a";
                const lockId = "b";
                const ttl = TimeSpan.fromMilliseconds(50);
                await adapter.acquire(key, lockId, ttl.toEndDate());
                await delayWithBuffer(ttl);

                const lockData = await adapter.getState(key);

                expect(lockData).toBeNull();
            });
            test("Should return null when lock is released with forceRelease method", async () => {
                const key = "a";
                const ttl = null;
                const lockId = "1";
                await adapter.acquire(key, lockId, ttl);

                await adapter.forceRelease(key);

                const lockData = await adapter.getState(key);

                expect(lockData).toBeNull();
            });
            test("Should return null when lock is released with release method", async () => {
                const key = "a";
                const ttl = null;
                const lockId = "1";
                await adapter.acquire(key, lockId, ttl);

                await adapter.release(key, lockId);

                const lockData = await adapter.getState(key);

                expect(lockData).toBeNull();
            });
            test("Should return ILockAdapterState when lock exists and is uenxpireable", async () => {
                const key = "a";
                const ttl = null;
                const lockId = "1";
                await adapter.acquire(key, lockId, ttl);

                const state = await adapter.getState(key);

                expect(state).toEqual({
                    owner: lockId,
                    expiration: ttl,
                } satisfies ILockAdapterState);
            });
            test("Should return ILockAdapterState when lock exists and is unexpired", async () => {
                const key = "a";
                const lockId = "1";

                const ttl = TimeSpan.fromMinutes(5);
                const currentDate = new Date();
                const expiration = ttl.toEndDate(currentDate);
                await adapter.acquire(key, lockId, ttl.toEndDate(currentDate));

                const state = await adapter.getState(key);

                expect(state).toEqual({
                    owner: lockId,
                    expiration,
                } satisfies ILockAdapterState);
            });
        });
        describe("method: removeByPrefix", () => {
            test(`Should remove all keys that start with prefix "cache"`, async () => {
                await adapter.acquire("cache/a", "lock-a", null);
                await adapter.acquire("cache/b", "lock-b", null);
                await adapter.acquire("c", "lock-c", null);

                await adapter.removeByPrefix("cache");

                expect(await adapter.getState("cache/a")).toBeNull();
                expect(await adapter.getState("cache/b")).toBeNull();
                expect(await adapter.getState("c")).not.toBeNull();
            });
            test("Should remove all keys when prefix is empty string", async () => {
                await adapter.acquire("cache/a", "lock-a", null);
                await adapter.acquire("cache/b", "lock-b", null);
                await adapter.acquire("c", "lock-c", null);

                await adapter.removeByPrefix("");

                expect(await adapter.getState("cache/a")).toBeNull();
                expect(await adapter.getState("cache/b")).toBeNull();
                expect(await adapter.getState("c")).toBeNull();
            });
        });
    });
}
