import { SessionNotFoundError } from "@/session/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ISession } from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link sessionTestSuite} to register shared `vitest` tests
 * for a custom {@link ISession} implementation.
 */
export type SessionTestSuiteSettings = {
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
     * Hook registration function used to prepare the session before every test.
     */
    beforeEach: typeof beforeEach;

    /**
     * Creates a fresh session instance before every test.
     */
    createSession: () => Promisable<ISession>;

    /**
     * Extra time added to expiration related delays so timing differences do
     * not cause flaky failures.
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
 * The `sessionTestSuite` function simplifies the process of testing your
 * custom implementation of {@link ISession | `ISession`}.
 */
export function sessionTestSuite(settings: SessionTestSuiteSettings): void {
    const {
        expect,
        test,
        createSession,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let session: ISession;
    beforeEach_(async () => {
        session = await createSession();
    });

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    const TTL = TimeSpan.fromMilliseconds(100);
    const LONG_TTL = TimeSpan.fromMinutes(5);
    describe("ISession tests:", () => {
        describe("method: get", () => {
            test(
                "Should return session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await session.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.get("a")).toEqual(data);
                },
            );
            test("Should return null when session does not exist", async () => {
                expect(await session.get("a")).toBeNull();
            });
            test("Should return null when session is expired", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL);

                expect(await session.get("a")).toBeNull();
            });
        });
        describe("method: getOr", () => {
            test(
                "Should return session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await session.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.getOr("a", { userId: "default" })).toEqual(data);
                },
            );
            test("Should return the default value when session does not exist", async () => {
                const defaultValue = { userId: "default" };

                expect(await session.getOr("a", defaultValue)).toEqual(defaultValue);
            });
            test("Should resolve a lazy default value when session does not exist", async () => {
                const defaultValue = { userId: "default" };

                expect(await session.getOr("a", () => defaultValue)).toEqual(defaultValue);
            });
            test("Should not persist the default value when session does not exist", async () => {
                await session.getOr("a", { userId: "default" });

                expect(await session.get("a")).toBeNull();
            });
            test(
                "Should return the default value when session is expired",
                { tags: ["Flaky"] },
                async () => {
                    const defaultValue = { userId: "default" };
                    await session.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL);

                    expect(await session.getOr("a", defaultValue)).toEqual(defaultValue);
                },
            );
        });
        describe("method: getOrFail", () => {
            test(
                "Should return session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await session.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.getOrFail("a")).toEqual(data);
                },
            );
            test("Should throw SessionNotFoundError when session does not exist", async () => {
                await expect(session.getOrFail("a")).rejects.toThrow(SessionNotFoundError);
            });
            test(
                "Should throw SessionNotFoundError when session is expired",
                { tags: ["Flaky"] },
                async () => {
                    await session.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL);

                    await expect(session.getOrFail("a")).rejects.toThrow(SessionNotFoundError);
                },
            );
        });
        describe("method: exists", () => {
            test("Should return true when session exists", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL.divide(2));

                expect(await session.exists("a")).toBe(true);
            });
            test("Should return false when session does not exist", async () => {
                expect(await session.exists("a")).toBe(false);
            });
            test("Should return false when session is expired", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL);

                expect(await session.exists("a")).toBe(false);
            });
        });
        describe("method: missing", () => {
            test("Should return false when session exists", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL.divide(2));

                expect(await session.missing("a")).toBe(false);
            });
            test("Should return true when session does not exist", async () => {
                expect(await session.missing("a")).toBe(true);
            });
            test("Should return true when session is expired", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL);

                expect(await session.missing("a")).toBe(true);
            });
        });
        describe("method: put", () => {
            test(
                "Should persist session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    await session.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL.divide(2));
                    await session.put("a", { userId: "2" }, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.get("a")).toEqual({ userId: "2" });
                },
            );
            test(
                "Should persist session data when session does not exist",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await session.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.get("a")).toEqual(data);
                },
            );
            test(
                "Should persist session data when session is expired",
                { tags: ["Flaky"] },
                async () => {
                    await session.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL);
                    await session.put("a", { userId: "2" }, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await session.get("a")).toEqual({ userId: "2" });
                },
            );
            test("Should replace the expiration", { tags: ["Flaky"] }, async () => {
                const shortTtl = TimeSpan.fromMilliseconds(50);
                await session.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL.divide(2));
                await session.put("a", { userId: "2" }, shortTtl);
                await delayWithBuffer(shortTtl);

                expect(await session.get("a")).toBeNull();
            });
        });
        describe("method: remove", () => {
            test("Should remove existing session data", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, LONG_TTL);
                await delayWithBuffer(TTL.divide(2));
                await session.remove("a");
                await delayWithBuffer(TTL.divide(2));

                expect(await session.get("a")).toBeNull();
            });
            test("Should ignore missing session", async () => {
                await expect(session.remove("a")).resolves.toBeUndefined();
            });
            test("Should only remove the targeted session", { tags: ["Flaky"] }, async () => {
                await session.put("a", { userId: "1" }, LONG_TTL);
                await session.put("b", { userId: "2" }, LONG_TTL);
                await delayWithBuffer(TTL.divide(2));
                await session.remove("a");
                await delayWithBuffer(TTL.divide(2));

                expect(await session.get("a")).toBeNull();
                expect(await session.get("b")).toEqual({ userId: "2" });
            });
        });
    });
}
