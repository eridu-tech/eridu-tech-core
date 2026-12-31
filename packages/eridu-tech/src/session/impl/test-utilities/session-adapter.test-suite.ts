import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { ISessionAdapter } from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link sessionAdapterTestSuite} to register shared `vitest`
 * tests for a custom {@link ISessionAdapter} implementation.
 */
export type SessionAdapterTestSuiteSettings = {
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
    createAdapter: () => Promisable<ISessionAdapter>;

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
 * The `sessionAdapterTestSuite` function simplifies the process of testing
 * your custom implementation of {@link ISessionAdapter | `ISessionAdapter`}.
 */
export function sessionAdapterTestSuite(settings: SessionAdapterTestSuiteSettings): void {
    const {
        expect,
        test,
        createAdapter,
        describe,
        beforeEach: beforeEach_,
        delayBuffer = TimeSpan.fromMilliseconds(10),
    } = settings;
    let adapter: ISessionAdapter;
    beforeEach_(async () => {
        adapter = await createAdapter();
    });

    async function delayWithBuffer(ttl: ITimeSpan): Promise<void> {
        await delay(TimeSpan.fromTimeSpan(ttl).addTimeSpan(delayBuffer));
    }

    const TTL = TimeSpan.fromMilliseconds(100);
    const LONG_TTL = TimeSpan.fromMinutes(5);
    describe("ISessionAdapter tests:", () => {
        describe("method: get", () => {
            test(
                "Should return session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await adapter.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await adapter.get("a")).toEqual(data);
                },
            );
            test("Should return null when session does not exist", async () => {
                expect(await adapter.get("a")).toBeNull();
            });
            test("Should return null when session is expired", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL);

                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe("method: put", () => {
            test(
                "Should persist session data when session exists",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL.divide(2));
                    await adapter.put("a", { userId: "2" }, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await adapter.get("a")).toEqual({ userId: "2" });
                },
            );
            test(
                "Should persist session data when session does not exist",
                { tags: ["Flaky"] },
                async () => {
                    const data = { userId: "1" };
                    await adapter.put("a", data, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await adapter.get("a")).toEqual(data);
                },
            );
            test(
                "Should persist session data when session is expired",
                { tags: ["Flaky"] },
                async () => {
                    await adapter.put("a", { userId: "1" }, TTL);
                    await delayWithBuffer(TTL);
                    await adapter.put("a", { userId: "2" }, TTL);
                    await delayWithBuffer(TTL.divide(2));

                    expect(await adapter.get("a")).toEqual({ userId: "2" });
                },
            );
            test("Should persist string payloads", async () => {
                await adapter.put("a", "encrypted-payload", LONG_TTL);

                expect(await adapter.get("a")).toBe("encrypted-payload");
            });
            test("Should replace the expiration", { tags: ["Flaky"] }, async () => {
                const shortTtl = TimeSpan.fromMilliseconds(50);
                await adapter.put("a", { userId: "1" }, TTL);
                await delayWithBuffer(TTL.divide(2));
                await adapter.put("a", { userId: "2" }, shortTtl);
                await delayWithBuffer(shortTtl);

                expect(await adapter.get("a")).toBeNull();
            });
        });
        describe("method: remove", () => {
            test("Should remove existing session data", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", { userId: "1" }, LONG_TTL);
                await delayWithBuffer(TTL.divide(2));
                await adapter.remove("a");
                await delayWithBuffer(TTL.divide(2));

                expect(await adapter.get("a")).toBeNull();
            });
            test("Should ignore missing session", async () => {
                await expect(adapter.remove("a")).resolves.toBeUndefined();
            });
            test("Should only remove the targeted session", { tags: ["Flaky"] }, async () => {
                await adapter.put("a", { userId: "1" }, LONG_TTL);
                await adapter.put("b", { userId: "2" }, LONG_TTL);
                await delayWithBuffer(TTL.divide(2));
                await adapter.remove("a");
                await delayWithBuffer(TTL.divide(2));

                expect(await adapter.get("a")).toBeNull();
                expect(await adapter.get("b")).toEqual({ userId: "2" });
            });
        });
    });
}
