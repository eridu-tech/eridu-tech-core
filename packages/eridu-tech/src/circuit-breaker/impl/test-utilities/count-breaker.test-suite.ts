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
    CountBreakerSettingsEnum,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link countBreakerTestSuite} to register the shared circuit breaker tests for the count policy.
 */
export type CountBreakerTestSuiteSettings = {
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

const circuitBreakerPolicySettings: Required<CountBreakerSettingsEnum> = {
    type: BREAKER_POLICIES.COUNT,
    failureThreshold: 0.2,
    successThreshold: 0.8,
    size: 10,
    minimumNumberOfCalls: 5,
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
export function countBreakerTestSuite(settings: CountBreakerTestSuiteSettings): void {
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

    describe("count-breaker ICircuitBreakerAdapter tests:", () => {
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

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should return CIRCUIT_BREAKER_STATE.OPEN when in OpenedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.OPEN);
            });
            test(
                "Should return CIRCUIT_BREAKER_STATE.HALF_OPEN when in HalfOpenedState",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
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
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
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
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> ClosedState when 5 failures has occurred", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> ClosedState when 1 failure and 5 successes has occurred", async () => {
                await adapter.trackFailure(KEY);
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
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> OpenedState when 1 failure, 5 successes and 2 failures has occurred", async () => {
                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.OPEN,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> OpenedState when 6 failures", async () => {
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

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.OPEN,
                } satisfies CircuitBreakerStateTransition);
            });
            test(
                "Should transition ClosedState -> OpenedState -> OpenedState when 6 failures and wait time is not reached",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(partialWaitTime);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState when 6 failures and wait time is reached",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test("Should transition ClosedState -> ClosedState when 1 failure, 8 successes and 1 failure", async () => {
                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> OpenedState when 2 failures, 7 successes and 1 failure", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.OPEN,
                } satisfies CircuitBreakerStateTransition);
            });
            test("Should transition ClosedState -> ClosedState when 1 failure, 10 successes and 1 failure", async () => {
                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                const state = await adapter.updateState(KEY);

                expect(state).toEqual({
                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                } satisfies CircuitBreakerStateTransition);
            });
            test(
                "Should transition ClosedState -> OpenedState -> OpenedState when 2 failures, 7 successes, 1 failure and wait time is not reached",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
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
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(partialWaitTime);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState when 2 failures, 7 successes, 1 failure and wait time is reached",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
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
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState -> HalfOpenedState when 6 failures, wait time is reached, 1 success has occurred",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState -> HalfOpenedState when 6 failures, wait time is reached, 5 successess has occurred",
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
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState -> HalfOpenedState when 6 failures, wait time is reached, 1 success and 4 failures has occurred",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState -> OpenedState when 6 failures, wait time is reached, 1 failures, 4 successess and 1 failure has occurred",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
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
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.OPEN,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
            test(
                "Should transition ClosedState -> OpenedState -> HalfOpenedState -> ClosedState when 6 failures, wait time is reached, 1 failures, 5 successess has occurred",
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

                    await adapter.trackFailure(KEY);
                    await adapter.updateState(KEY);

                    await delayWithBuffer(waitTime);
                    await adapter.updateState(KEY);

                    await adapter.trackFailure(KEY);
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
                    const state = await adapter.updateState(KEY);

                    expect(state).toEqual({
                        from: CIRCUIT_BREAKER_STATE.HALF_OPEN,
                        to: CIRCUIT_BREAKER_STATE.CLOSED,
                    } satisfies CircuitBreakerStateTransition);
                },
            );
        });
        describe("method: updateState / trackFailure / isolate", () => {
            test("Should transition to IsolatedState when in ClosedState", async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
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

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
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

                    await adapter.trackSuccess(KEY);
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
                    await adapter.updateState(KEY);

                    await adapter.trackSuccess(KEY);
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

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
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

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.reset(KEY);

                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                const state = await adapter.getState(KEY);
                expect(state).toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should reset when in HalfOpenState", { tags: ["Flaky"] }, async () => {
                await adapter.trackFailure(KEY);
                await adapter.updateState(KEY);

                await adapter.trackFailure(KEY);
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
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
                await adapter.updateState(KEY);

                await adapter.trackSuccess(KEY);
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
    });
}

countBreakerTestSuite.circuitBreakerPolicySettings = circuitBreakerPolicySettings;
countBreakerTestSuite.backoffPolicySettings = backoffPolicySettings;
