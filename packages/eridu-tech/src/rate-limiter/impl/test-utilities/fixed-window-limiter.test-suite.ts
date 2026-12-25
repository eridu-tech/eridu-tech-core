import { BACKOFFS } from "@/backoff-policies/impl/core/_module-exports.js";
import { LIMITER_POLICIES } from "@/rate-limiter/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ConstantBackoffSettingsEnum } from "@/backoff-policies/impl/core/_module-exports.js";
import type {
    FixedWindowLimiterSettingsEnum,
    IRateLimiterAdapter,
    IRateLimiterAdapterState,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings for {@link fixedWindowLimiterTestSuite}.
 *
 * Supplies the test framework APIs and creates a fresh fixed window adapter
 * for each test.
 */
export type FixedWindowLimiterTestSuiteSettings = {
    /**
     * Assertion API from the test framework.
     */
    expect: ExpectStatic;
    /**
     * Test registration API from the test framework.
     */
    test: TestAPI;
    /**
     * Suite registration API from the test framework.
     */
    describe: SuiteAPI;
    /**
     * Hook registration API from the test framework.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates the rate limiter adapter under test. Called before each test.
     */
    createAdapter: () => Promisable<IRateLimiterAdapter>;

    /**
     * Extra wait time added after an elapsed timer so scheduling delays do not
     * cause flaky assertions.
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

const rateLimiterPolicySettings: Required<FixedWindowLimiterSettingsEnum> = {
    type: LIMITER_POLICIES.FIXED_WINDOW,
    window: TimeSpan.fromMilliseconds(100),
};

const backoffPolicySettings: Required<ConstantBackoffSettingsEnum> = {
    type: BACKOFFS.CONSTANT,
    delay: TimeSpan.fromMilliseconds(50),
    jitter: null,
};

/**
 *
 *
 */
export function fixedWindowLimiterTestSuite(settings: FixedWindowLimiterTestSuiteSettings): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let adapter: IRateLimiterAdapter;
    describe("fixed-window-limiter IRateLimiterAdapter tests:", () => {
        beforeEach_(async () => {
            adapter = await createAdapter();
        });

        const KEY = "a";
        const LIMIT = 4;

        async function delayWithBuffer(timeSpan: TimeSpan): Promise<void> {
            await delay(TimeSpan.fromTimeSpan(timeSpan).addTimeSpan(delayBuffer));
        }

        describe("method: getState", () => {
            test("Should return null when updateState method have not been called", async () => {
                const state = await adapter.getState(KEY);

                expect(state).toBeNull();
            });
            test("Should return AllowedState attempt when 3 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.getState(KEY);

                expect(state).toEqual({
                    success: true,
                    attempt: 3,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test("Should return AllowedState attempt when 4 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.getState(KEY);

                expect(state).toEqual({
                    success: true,
                    attempt: 4,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test(
                "Should return null when 4 attempts occurs during window time and resetTime is awaited",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);

                    const state1 = await adapter.updateState(KEY, LIMIT);
                    await delayWithBuffer(
                        TimeSpan.fromDateRange({
                            end: state1.resetTime,
                        }),
                    );

                    const state2 = await adapter.getState(KEY);
                    expect(state2).toBeNull();
                },
            );
            test("Should return BlockedState when 5 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.getState(KEY);

                expect(state).toEqual({
                    success: false,
                    attempt: 1,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test("Should return BlockedState attempt when 6 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.getState(KEY);

                expect(state).toEqual({
                    success: false,
                    attempt: 2,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test(
                "Should return null when 6 attempts occurs during window time and resetTime is awaited",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);

                    const state1 = await adapter.updateState(KEY, LIMIT);
                    await delayWithBuffer(
                        TimeSpan.fromDateRange({
                            end: state1.resetTime,
                        }),
                    );

                    const state2 = await adapter.getState(KEY);
                    expect(state2).toBeNull();
                },
            );
        });
        describe("method: updateState", () => {
            test("Should return AllowedState with incremented attempt when 3 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.updateState(KEY, LIMIT);

                expect(state).toEqual({
                    success: true,
                    attempt: 3,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test("Should return AllowedState with incremented attempt when 4 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.updateState(KEY, LIMIT);

                expect(state).toEqual({
                    success: true,
                    attempt: 4,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test(
                "Should return reseted AllowedState when 4 attempts occurs during window time and resetTime is awaited",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);

                    const state1 = await adapter.updateState(KEY, LIMIT);
                    await delayWithBuffer(
                        TimeSpan.fromDateRange({
                            end: state1.resetTime,
                        }),
                    );

                    const state2 = await adapter.updateState(KEY, LIMIT);
                    expect(state2).toEqual({
                        success: true,
                        attempt: 1,
                        resetTime: expect.any(Date) as Date,
                    } satisfies IRateLimiterAdapterState);
                },
            );
            test("Should return BlockedState when 5 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.updateState(KEY, LIMIT);

                expect(state).toEqual({
                    success: false,
                    attempt: 1,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test("Should return BlockedState with incremented attempt when 6 attempts occurs during window time", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                const state = await adapter.updateState(KEY, LIMIT);

                expect(state).toEqual({
                    success: false,
                    attempt: 2,
                    resetTime: expect.any(Date) as Date,
                } satisfies IRateLimiterAdapterState);
            });
            test(
                "Should return reseted AllowedState when 6 attempts occurs during window time and resetTime is awaited",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);
                    await adapter.updateState(KEY, LIMIT);

                    const state1 = await adapter.updateState(KEY, LIMIT);
                    await delayWithBuffer(
                        TimeSpan.fromDateRange({
                            end: state1.resetTime,
                        }),
                    );

                    const state2 = await adapter.updateState(KEY, LIMIT);
                    expect(state2).toEqual({
                        success: true,
                        attempt: 1,
                        resetTime: expect.any(Date) as Date,
                    } satisfies IRateLimiterAdapterState);
                },
            );
        });
        describe("method: reset", () => {
            test("Should return null when reseted in AllowedState", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                await adapter.reset(KEY);
                const state = await adapter.getState(KEY);

                expect(state).toBeNull();
            });
            test("Should return null when reseted in BlockedState", async () => {
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);
                await adapter.updateState(KEY, LIMIT);

                await adapter.reset(KEY);
                const state = await adapter.getState(KEY);

                expect(state).toBeNull();
            });
        });
        describe("method: removeByPrefix", () => {
            test(`Should remove all keys that start with prefix "cache"`, async () => {
                await adapter.updateState("cache/a", LIMIT);
                await adapter.updateState("cache/b", LIMIT);
                await adapter.updateState("c", LIMIT);

                await adapter.removeByPrefix("cache");

                expect(await adapter.getState("cache/a")).toBeNull();
                expect(await adapter.getState("cache/b")).toBeNull();
                expect(await adapter.getState("c")).not.toBeNull();
            });
            test("Should remove all keys when prefix is empty string", async () => {
                await adapter.updateState("cache/a", LIMIT);
                await adapter.updateState("cache/b", LIMIT);
                await adapter.updateState("c", LIMIT);

                await adapter.removeByPrefix("");

                expect(await adapter.getState("cache/a")).toBeNull();
                expect(await adapter.getState("cache/b")).toBeNull();
                expect(await adapter.getState("c")).toBeNull();
            });
        });
    });
}

fixedWindowLimiterTestSuite.rateLimiterPolicySettings = rateLimiterPolicySettings;
fixedWindowLimiterTestSuite.backoffPolicySettings = backoffPolicySettings;
