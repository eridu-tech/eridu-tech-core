import { BACKOFFS } from "@/backoff-policies/impl/core/_module-exports.js";
import {
    BREAKER_POLICIES,
    CIRCUIT_BREAKER_STATE,
} from "@/circuit-breaker/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ConstantBackoffSettingsEnum } from "@/backoff-policies/impl/core/_module-exports.js";
import type {
    CircuitBreakerStateTransition,
    ICircuitBreakerAdapter,
    ConsecutiveBreakerSettingsEnum,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link consecutiveBreakerTestSuite} to register the shared circuit breaker tests for the consecutive policy.
 */
export type ConsecutiveBreakerTestSuiteSettings = {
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
     * Creates a fresh circuit breaker adapter for every test.
     */
    createAdapter: () => Promisable<ICircuitBreakerAdapter>;

    /**
     * Extra time added to backoff delays so timing differences do not cause flaky failures.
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

const circuitBreakerPolicySettings: Required<ConsecutiveBreakerSettingsEnum> = {
    type: BREAKER_POLICIES.CONSECUTIVE,
    failureThreshold: 5,
    successThreshold: 5,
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
export function consecutiveBreakerTestSuite(settings: ConsecutiveBreakerTestSuiteSettings): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let adapter: ICircuitBreakerAdapter;
    const waitTime = TimeSpan.fromTimeSpan(backoffPolicySettings.delay);
    // The `wait time is not reached` cases sleep for a fraction of the wait time so slow
    // adapters (network or database backed) still keep a wide margin before it elapses.
    const partialWaitTime = TimeSpan.fromMilliseconds(1);

    describe("consecutive-breaker ICircuitBreakerAdapter tests:", () => {
        beforeEach_(async () => {
            adapter = await createAdapter();
        });

        const KEY = "a";
        async function delayWithBuffer(timeSpan: ITimeSpan): Promise<void> {
            await delay(TimeSpan.fromTimeSpan(timeSpan).addTimeSpan(delayBuffer));
        }

        describe("method: getState", () => {
            test("Should return CIRCUIT_BREAKER_STATE.CLOSED as initial state", async () => {
                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should return CIRCUIT_BREAKER_STATE.CLOSED when in ClosedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should return CIRCUIT_BREAKER_STATE.OPEN when in OpenedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.OPEN);
            });
            test(
                "Should return CIRCUIT_BREAKER_STATE.HALF_OPEN when in HalfOpenState",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    const state = await adapter.getState(KEY);

                    expect(state).toBe(CIRCUIT_BREAKER_STATE.HALF_OPEN);
                },
            );
            test("Should return CIRCUIT_BREAKER_STATE.ISOLATED when in IsolatedState", async () => {
                await adapter.isolate(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.ISOLATED);
            });
        });
        describe("method: updateState / trackFailure / trackSuccess", () => {
            test("Should transition ClosedState -> ClosedState when 1 failure has occurred", async () => {
                await adapter.trackFailure(KEY);
                const transition = await adapter.updateState(KEY);

                expect(transition).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> ClosedState when 4 consecutive failures has occurred", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const transition = await adapter.updateState(KEY);

                expect(transition).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> OpenState when 5 consecutive failures has occurred", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const transition = await adapter.updateState(KEY);

                expect(transition).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.OPEN,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> ClosedState when 4 consecutive failures, 1 success and 1 failure has occurred", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const transition = await adapter.updateState(KEY);

                expect(transition).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test(
                "Should transition ClosedState -> OpenState -> OpenState when 5 consecutive failures has occurred and wait time is not reached",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(partialWaitTime);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState when 5 consecutive failures has occurred and wait time is reached",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState -> HalfOpenState when 5 consecutive failures, wait time is reached and 1 consecutive successes has occurred",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState -> HalfOpenState when 5 consecutive failures, wait time is reached and 4 consecutive successes has occurred",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState -> ClosedState when 5 consecutive failures, wait time is reached and 5 consecutive successes has occurred",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.CLOSED,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState -> OpenState when 5 consecutive failures, wait time is reached and 1 failure has occurred",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenState -> HalfOpenState -> OpenState when 5 consecutive failures, wait time is reached, 4 consecutive successes and 1 failure has occurred",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    const transition = await adapter.updateState(KEY);

                    expect(transition).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
        });
        describe("method: updateState / trackFailure / isolate / getState", () => {
            test("Should transition to IsolatedState when in ClosedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.isolate(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.ISOLATED);
            });
            test("Should transition to IsolatedState when in OpenedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.isolate(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.ISOLATED);
            });
            test(
                "Should transition to IsolatedState when in HalfOpenState",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.isolate(KEY);

                    const state = await adapter.getState(KEY);

                    expect(state).toBe(CIRCUIT_BREAKER_STATE.ISOLATED);
                },
            );
        });
        describe("method: updateState / trackFailure / reset", () => {
            test("Should reset when in ClosedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.reset(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should reset when in OpenedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.reset(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should reset when in HalfOpenState", { tags: ["Flaky"] }, async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await delayWithBuffer(waitTime);
                await adapter.updateState(KEY);

                await adapter.reset(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should reset when in IsolatedState", async () => {
                await adapter.isolate(KEY);

                await adapter.reset(KEY);

                const state = await adapter.getState(KEY);

                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
        });
        describe("method: removeByPrefix", () => {
            test(`Should remove all keys that start with prefix "cache"`, async () => {
                await adapter.isolate("cache/a");
                await adapter.isolate("cache/b");
                await adapter.isolate("c");

                await adapter.removeByPrefix("cache");

                expect(await adapter.getState("cache/a")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
                expect(await adapter.getState("cache/b")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
                expect(await adapter.getState("c")).toBe(CIRCUIT_BREAKER_STATE.ISOLATED);
            });
            test("Should remove all keys when prefix is empty string", async () => {
                await adapter.isolate("cache/a");
                await adapter.isolate("cache/b");
                await adapter.isolate("c");

                await adapter.removeByPrefix("");

                expect(await adapter.getState("cache/a")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
                expect(await adapter.getState("cache/b")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
                expect(await adapter.getState("c")).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
        });

        test.skip("TEST", async () => {
            await adapter.trackFailure(KEY);
            await adapter.updateState(KEY);
        });
    });
}

consecutiveBreakerTestSuite.circuitBreakerPolicySettings = circuitBreakerPolicySettings;
consecutiveBreakerTestSuite.backoffPolicySettings = backoffPolicySettings;
