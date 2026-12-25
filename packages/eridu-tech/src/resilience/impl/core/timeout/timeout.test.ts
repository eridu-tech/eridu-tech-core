import { describe, expect, test, vi } from "vite-plus/test";

import { use } from "@/middleware/impl/core/_module-exports.js";
import { TimeoutResilienceError } from "@/resilience/impl/core/resilience.errors.js";
import { timeout } from "@/resilience/impl/core/timeout/timeout.js";
import { TO_MILLISECONDS } from "@/time-span/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { OnTimeoutData } from "@/resilience/impl/core/timeout/timeout.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

describe("function: timeout", { tags: ["Memory", "Impl", "Resilience"] }, () => {
    describe("basic timeout behavior", () => {
        test("Should return the result when function completes before timeout", async () => {
            const fn = use(
                (): Promise<string> => Promise.resolve("success"),
                [timeout({ waitTime: TimeSpan.fromMilliseconds(100) })],
            );
            expect(await fn()).toBe("success");
        });

        test(
            "Should throw TimeoutResilienceError when function exceeds wait time",
            { tags: ["Flaky"] },
            async () => {
                const fn = use(async (): Promise<string> => {
                    await delay(TimeSpan.fromMilliseconds(200));
                    return "late";
                }, [timeout({ waitTime: TimeSpan.fromMilliseconds(50) })]);
                await expect(fn()).rejects.toThrow(TimeoutResilienceError);
            },
        );

        test(
            "Should include the configured waitTime in TimeoutResilienceError",
            { tags: ["Flaky"] },
            async () => {
                const waitTime = TimeSpan.fromMilliseconds(50);
                const fn = use(async (): Promise<string> => {
                    await delay(TimeSpan.fromMilliseconds(200));
                    return "late";
                }, [timeout({ waitTime })]);
                const error = await fn().catch((reason: unknown) => reason);

                expect(error).toBeInstanceOf(TimeoutResilienceError);
                const timeoutError = error as TimeoutResilienceError;
                expect(timeoutError.waitTime.toMilliseconds()).toBe(waitTime.toMilliseconds());
            },
        );

        test("Should rethrow non-timeout errors from the function", async () => {
            const originalError = new Error("original failure");
            const fn = use(
                (): Promise<string> => Promise.reject(originalError),
                [timeout({ waitTime: TimeSpan.fromMilliseconds(100) })],
            );
            await expect(fn()).rejects.toBe(originalError);
        });

        test("Should pass arguments through to the original function", async () => {
            const fn = use(
                (a: number, b: number): Promise<number> => Promise.resolve(a + b),
                [timeout({ waitTime: TimeSpan.fromMilliseconds(100) })],
            );
            expect(await fn(2, 3)).toBe(5);
        });

        test(
            "Should use default waitTime of 2 seconds when not specified",
            { tags: ["Flaky"], timeout: 5000 },
            async () => {
                const fn = use(async (): Promise<string> => {
                    await delay(TimeSpan.fromSeconds(3));
                    return "late";
                }, [timeout()]);
                await expect(fn()).rejects.toThrow(TimeoutResilienceError);
            },
        );
    });

    describe("setting: onTimeout callback", () => {
        test("Should call onTimeout when timeout occurs", { tags: ["Flaky"] }, async () => {
            const onTimeoutFn = vi.fn<InvocableFn<[data: OnTimeoutData<[]>]>>();
            const fn = use(async (): Promise<string> => {
                await delay(TimeSpan.fromMilliseconds(200));
                return "late";
            }, [
                timeout({
                    waitTime: TimeSpan.fromMilliseconds(50),
                    onTimeout: onTimeoutFn,
                }),
            ]);
            await expect(fn()).rejects.toThrow(TimeoutResilienceError);
            expect(onTimeoutFn).toHaveBeenCalledOnce();
        });

        test("Should not call onTimeout when function succeeds before timeout", async () => {
            const onTimeoutFn = vi.fn<InvocableFn<[data: OnTimeoutData<[]>]>>();
            const fn = use(
                (): Promise<string> => Promise.resolve("success"),
                [
                    timeout({
                        waitTime: TimeSpan.fromMilliseconds(100),
                        onTimeout: onTimeoutFn,
                    }),
                ],
            );
            await fn();
            expect(onTimeoutFn).not.toHaveBeenCalled();
        });

        test(
            "Should call onTimeout with correct waitTime and args",
            { tags: ["Flaky"] },
            async () => {
                const onTimeoutFn =
                    vi.fn<InvocableFn<[data: OnTimeoutData<[_a: number, _b: string]>]>>();
                const fn = use(
                    async (_a: number, _b: string): Promise<string> => {
                        await delay(TimeSpan.fromMilliseconds(200));
                        return "late";
                    },
                    [
                        timeout({
                            waitTime: TimeSpan.fromMilliseconds(50),
                            onTimeout: onTimeoutFn,
                        }),
                    ],
                );
                await expect(fn(42, "hello")).rejects.toThrow(TimeoutResilienceError);
                expect(onTimeoutFn).toHaveBeenCalledWith(
                    expect.objectContaining({
                        args: [42, "hello"],
                        waitTime: expect.objectContaining({
                            [TO_MILLISECONDS]: expect.any(
                                Function,
                            ) as ITimeSpan[typeof TO_MILLISECONDS],
                        }) as ITimeSpan,
                    }),
                );
                const callArg = onTimeoutFn.mock.calls[0]?.[0];
                if (callArg === undefined) {
                    throw new Error("Expected onTimeoutFn to have been called");
                }
                expect(callArg.waitTime.toMilliseconds()).toBe(50);
            },
        );

        test("Should not throw when onTimeout callback throws", { tags: ["Flaky"] }, async () => {
            const fn = use(async (): Promise<string> => {
                await delay(TimeSpan.fromMilliseconds(200));
                return "late";
            }, [
                timeout({
                    waitTime: TimeSpan.fromMilliseconds(50),
                    onTimeout: () => {
                        throw new Error("callback error");
                    },
                }),
            ]);
            await expect(fn()).rejects.toThrow(TimeoutResilienceError);
        });

        test("Should not call onTimeout when function throws before timeout", async () => {
            const onTimeoutFn = vi.fn<InvocableFn<[data: OnTimeoutData<[]>]>>();
            const fn = use(
                (): Promise<string> => Promise.reject(new Error("fail")),
                [
                    timeout({
                        waitTime: TimeSpan.fromMilliseconds(100),
                        onTimeout: onTimeoutFn,
                    }),
                ],
            );
            await expect(fn()).rejects.toThrow("fail");
            expect(onTimeoutFn).not.toHaveBeenCalled();
        });
    });
});
