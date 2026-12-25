import { LOCK_STATE } from "@/lock/contracts/_module-exports.js";
import { createIsTimeSpanEqualityTester } from "@/test-utilities/impl/core/functions/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type {
    ILock,
    ILockAcquiredState,
    ILockExpiredState,
    ILockFactory,
    ILockUnavailableState,
} from "@/lock/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings that {@link lockFactorySerdeTestSuite} uses to register and run the serde tests for a lock factory.
 * The `expect`, `test`, `describe`, and `beforeEach` fields are the test runner APIs injected into the suite.
 */
export type LockFactorySerdeTestSuiteSettings = {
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
     * Hook function used to register the setup callback that calls {@link LockFactorySerdeTestSuiteSettings.createLockFactory} before each test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates the lock factory and serde pair that is tested.
     * The function is called before each test and may return a promise.
     */
    createLockFactory: () => Promisable<{
        /**
         * Factory that creates the lock instances whose serialized form is tested.
         */
        lockFactory: ILockFactory;
        /**
         * Serde used to serialize and deserialize lock instances created by `lockFactory`.
         */
        serde: ISerde;
    }>;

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

    /**
     * Tolerance used when comparing {@link ITimeSpan} values with the equality tester that the suite registers.
     * It absorbs small differences between the expected and actual remaining time of a lock.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMilliseconds(10)
     * ```
     */
    timeSpanEqualityBuffer?: ITimeSpan;
};

/**
 * The `lockFactorySerdeTestSuite` function simplifies the process of testing the serde behavior of your custom implementation of {@link ILockFactory | `ILockFactory`} with `vitest`.
 */
export function lockFactorySerdeTestSuite(settings: LockFactorySerdeTestSuiteSettings): void {
    const {
        expect,
        test,
        describe,
        createLockFactory,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
        timeSpanEqualityBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;

    let lockFactory: ILockFactory;
    let serde: ISerde;

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    describe("ILockFactory Serde tests:", () => {
        beforeEach_(async () => {
            const { lockFactory: lockFactory_, serde: serde_ } = await createLockFactory();
            lockFactory = lockFactory_;
            serde = serde_;
        });
        test("Should return ILockExpiredState when is derserialized and key doesnt exists", async () => {
            const key = "a";
            const ttl = TimeSpan.fromMilliseconds(50);

            const lock = lockFactory.create(key, {
                ttl,
            });
            const deserializedLock = serde.deserialize<ILock>(serde.serialize(lock));
            const result = await deserializedLock.getState();

            expect(result).toEqual({
                type: LOCK_STATE.EXPIRED,
            } satisfies ILockExpiredState);
        });
        test(
            "Should return ILockExpiredState when is derserialized and key is expired",
            { tags: ["Flaky"] },
            async () => {
                const key = "a";
                const ttl = TimeSpan.fromMilliseconds(50);

                const lock = lockFactory.create(key, {
                    ttl,
                });
                await lock.acquire();
                await delayWithBuffer(ttl);

                const deserializedLock = serde.deserialize<ILock>(serde.serialize(lock));
                const result = await deserializedLock.getState();

                expect(result).toEqual({
                    type: LOCK_STATE.EXPIRED,
                } satisfies ILockExpiredState);
            },
        );
        test("Should return ILockExpiredState when is derserialized and all key is released with forceRelease method", async () => {
            const key = "a";

            const ttl1 = null;
            const lock1 = lockFactory.create(key, {
                ttl: ttl1,
            });
            await lock1.acquire();

            const ttl2 = null;
            const lock2 = lockFactory.create(key, {
                ttl: ttl2,
            });
            await lock2.acquire();

            await lock2.forceRelease();

            const deserializedLock1 = serde.deserialize<ILock>(serde.serialize(lock1));
            const result = await deserializedLock1.getState();

            expect(result).toEqual({
                type: LOCK_STATE.EXPIRED,
            } satisfies ILockExpiredState);
        });
        test("Should return ILockExpiredState when is derserialized and all key is released with release method", async () => {
            const key = "a";

            const ttl1 = null;
            const lock1 = lockFactory.create(key, {
                ttl: ttl1,
            });
            await lock1.acquire();

            const ttl2 = null;
            const lock2 = lockFactory.create(key, {
                ttl: ttl2,
            });
            await lock2.acquire();

            await lock1.release();
            await lock2.release();

            const deserializedLock2 = serde.deserialize<ILock>(serde.serialize(lock2));
            const result = await deserializedLock2.getState();

            expect(result).toEqual({
                type: LOCK_STATE.EXPIRED,
            } satisfies ILockExpiredState);
        });
        test("Should return ILockAcquiredState when is derserialized and key is unexpireable", async () => {
            const key = "a";
            const ttl = null;
            const lock = lockFactory.create(key, {
                ttl,
            });
            await lock.acquire();

            const deserializedLock = serde.deserialize<ILock>(serde.serialize(lock));
            const state = await deserializedLock.getState();

            expect(state).toEqual({
                type: LOCK_STATE.ACQUIRED,
                remainingTime: ttl,
            } satisfies ILockAcquiredState);
        });
        test("Should return ILockAcquiredState when is derserialized and key is unexpired", async () => {
            expect.addEqualityTesters([createIsTimeSpanEqualityTester(timeSpanEqualityBuffer)]);

            const key = "a";
            const ttl = TimeSpan.fromMilliseconds(50);
            const lock = lockFactory.create(key, {
                ttl,
            });
            await lock.acquire();

            const deserializedLock = serde.deserialize<ILock>(serde.serialize(lock));
            const state = await deserializedLock.getState();

            expect(state).toEqual({
                type: LOCK_STATE.ACQUIRED,
                remainingTime: ttl,
            } satisfies ILockAcquiredState);
        });
        test("Should return ILockUnavailableState when is derserialized and key is acquired by different lock-id", async () => {
            const key = "a";
            const ttl = null;
            const lock1 = lockFactory.create(key, {
                ttl,
            });
            await lock1.acquire();

            const lock2 = lockFactory.create(key, {
                ttl,
            });
            const deserializedLock2 = serde.deserialize<ILock>(serde.serialize(lock2));
            const state = await deserializedLock2.getState();

            expect(state).toEqual({
                type: LOCK_STATE.UNAVAILABLE,
                owner: lock1.id,
            } satisfies ILockUnavailableState);
        });
    });
}
