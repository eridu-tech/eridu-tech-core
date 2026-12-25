import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { TimeSpan } from "@/time-span/impl/core/time-span.js";
import { delay } from "@/utilities/impl/core/functions/delay.js";

describe("function: delay", { tags: ["Impl", "Utilities"] }, () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    test("Should resolve after the given time", { tags: ["Flaky"] }, async () => {
        vi.useFakeTimers();
        const onResolve = vi.fn<() => void>();

        const promise = delay(TimeSpan.fromMilliseconds(100)).then(onResolve);

        await vi.advanceTimersByTimeAsync(99);
        expect(onResolve).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);
        await promise;
        expect(onResolve).toHaveBeenCalledOnce();
    });
    test("Should resolve without a signal", { tags: ["Flaky"] }, async () => {
        vi.useFakeTimers();
        const onResolve = vi.fn<() => void>();

        const promise = delay(TimeSpan.fromMilliseconds(5)).then(onResolve);

        await vi.advanceTimersByTimeAsync(5);
        await promise;

        expect(onResolve).toHaveBeenCalledOnce();
    });
    test(
        "Should reject with the abort reason when the signal is already aborted",
        { tags: ["Flaky"] },
        async () => {
            const controller = new AbortController();
            const reason = new Error("stopped");
            controller.abort(reason);

            await expect(delay(TimeSpan.fromMilliseconds(100), controller.signal)).rejects.toBe(
                reason,
            );
        },
    );
    test(
        "Should reject with the abort reason when aborted while waiting",
        { tags: ["Flaky"] },
        async () => {
            vi.useFakeTimers();
            const controller = new AbortController();
            const reason = new Error("stopped");

            const promise = delay(TimeSpan.fromMilliseconds(1000), controller.signal);
            await vi.advanceTimersByTimeAsync(10);
            controller.abort(reason);

            await expect(promise).rejects.toBe(reason);
        },
    );
    test("Should clear the pending timer when aborted", { tags: ["Flaky"] }, async () => {
        vi.useFakeTimers();
        const controller = new AbortController();

        const promise = delay(TimeSpan.fromMilliseconds(1000), controller.signal);
        controller.abort(new Error("stopped"));

        await expect(promise).rejects.toThrow("stopped");
        expect(vi.getTimerCount()).toBe(0);
    });
    test("Should not resolve after the signal is aborted", { tags: ["Flaky"] }, async () => {
        vi.useFakeTimers();
        const controller = new AbortController();
        const onResolve = vi.fn<() => void>();

        const promise = delay(TimeSpan.fromMilliseconds(1000), controller.signal).then(
            onResolve,
            () => {},
        );
        controller.abort(new Error("stopped"));
        await vi.advanceTimersByTimeAsync(1000);
        await promise;

        expect(onResolve).not.toHaveBeenCalled();
    });
});
