import { beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    defaultHttpRouterAdapter,
    HttpRes,
    HttpRouter,
} from "@/http-router/implementations/derivables/_module-exports.js";
import {
    FailedAcquireLockError,
    FailedRefreshLockError,
    FailedReleaseLockError,
    UnableToAcquireLockError,
    UnableToForceReleaseLockError,
    UnableToGetStateLockError,
    UnableToRefreshLockError,
    UnableToReleaseLockError,
} from "@/lock/contracts/_module-exports.js";
import { withHttpLockError } from "@/lock/implementations/middlewares/with-http-lock-error/with-http-lock-error.js";

import type { IHttpRouter } from "@/http-router/contracts/_module-exports.js";
import type { AllLockErrors } from "@/lock/contracts/_module-exports.js";

type TestData = {
    name: string;
    status: number;
    message: string;
    error: AllLockErrors;
};

describe(
    "file: with-http-lock-error.ts",
    { tags: ["Memory", "Middlewares", "Implementations", "Lock"] },
    () => {
        describe("function: withHttpLockError", () => {
            let router: IHttpRouter;

            beforeEach(() => {
                router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.use(withHttpLockError());
            });
            const testCases: Array<TestData> = [
                {
                    name: "FailedAcquireLockError",
                    status: 409,
                    message: "Lock is not available",
                    error: FailedAcquireLockError.create("a"),
                },
                {
                    name: "FailedReleaseLockError",
                    status: 409,
                    message: "Lock is not available",
                    error: FailedReleaseLockError.create("a", "lock-1"),
                },
                {
                    name: "FailedRefreshLockError",
                    status: 409,
                    message: "Lock is not available",
                    error: FailedRefreshLockError.create("a", "lock-1"),
                },
                {
                    name: "UnableToAcquireLockError",
                    status: 503,
                    message: "Lock adapter failed",
                    error: UnableToAcquireLockError.create("a"),
                },
                {
                    name: "UnableToReleaseLockError",
                    status: 503,
                    message: "Lock adapter failed",
                    error: UnableToReleaseLockError.create("a", "lock-1"),
                },
                {
                    name: "UnableToForceReleaseLockError",
                    status: 503,
                    message: "Lock adapter failed",
                    error: UnableToForceReleaseLockError.create("a"),
                },
                {
                    name: "UnableToRefreshLockError",
                    status: 503,
                    message: "Lock adapter failed",
                    error: UnableToRefreshLockError.create("a", "lock-1"),
                },
                {
                    name: "UnableToGetStateLockError",
                    status: 503,
                    message: "Lock adapter failed",
                    error: UnableToGetStateLockError.create("a"),
                },
            ];

            test.each(testCases)(
                "Should convert $name to an HttpError response with status $status",
                async (testCase) => {
                    router.endpoint({
                        url: "/error",
                        method: ["GET"],
                        handler: () => {
                            throw testCase.error;
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/error"),
                    );

                    expect(response.status).toBe(testCase.status);
                    await expect(response.json()).resolves.toEqual({
                        name: "HttpError",
                        status: String(testCase.status),
                        message: testCase.message,
                    });
                },
            );
            test("Should return a generic 500 response when the error is not a lock error", async () => {
                router.endpoint({
                    url: "/error",
                    method: ["GET"],
                    handler: () => {
                        throw new Error("generic");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/error"),
                );

                expect(response.status).toBe(500);
                await expect(response.text()).resolves.toBe(
                    "Unexpected error occurred",
                );
            });
            test("Should return the endpoint response when nothing is thrown", async () => {
                router.endpoint({
                    url: "/ok",
                    method: ["GET"],
                    handler: () => HttpRes.json({ ok: true }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/ok"),
                );

                expect(response.status).toBe(200);
                await expect(response.json()).resolves.toEqual({ ok: true });
            });
        });
    },
);
