import { beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    defaultHttpRouterAdapter,
    HttpRes,
    HttpRouter,
} from "@/http-router/implementations/derivables/_module-exports.js";
import {
    FailedRefreshSemaphoreError,
    FailedReleaseSemaphoreError,
    LimitReachedSemaphoreError,
    UnableToAcquireSemaphoreError,
    UnableToForceReleaseAllSemaphoreError,
    UnableToGetStateSemaphoreError,
    UnableToRefreshSemaphoreError,
    UnableToReleaseSemaphoreError,
} from "@/semaphore/contracts/_module-exports.js";
import { withHttpSemaphoreError } from "@/semaphore/implementations/middlewares/with-http-semaphore-error/with-http-semaphore-error.js";

import type { IHttpRouter } from "@/http-router/contracts/_module-exports.js";
import type { AllSemaphoreErrors } from "@/semaphore/contracts/_module-exports.js";

type TestData = {
    name: string;
    status: number;
    message: string;
    error: AllSemaphoreErrors;
};

describe(
    "file: with-http-semaphore-error.ts",
    { tags: ["Memory", "Middlewares", "Implementations", "Semaphore"] },
    () => {
        describe("function: withHttpSemaphoreError", () => {
            let router: IHttpRouter;

            beforeEach(() => {
                router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.use(withHttpSemaphoreError());
            });
            const testCases: Array<TestData> = [
                {
                    name: "LimitReachedSemaphoreError",
                    status: 429,
                    message: "Semaphore limit reached",
                    error: LimitReachedSemaphoreError.create("a"),
                },
                {
                    name: "FailedRefreshSemaphoreError",
                    status: 409,
                    message: "Semaphore slot is no longer valid",
                    error: FailedRefreshSemaphoreError.create("a", "slot-1"),
                },
                {
                    name: "FailedReleaseSemaphoreError",
                    status: 409,
                    message: "Semaphore slot is no longer valid",
                    error: FailedReleaseSemaphoreError.create("a", "slot-1"),
                },
                {
                    name: "UnableToAcquireSemaphoreError",
                    status: 503,
                    message: "Semaphore adapter failed",
                    error: UnableToAcquireSemaphoreError.create("a"),
                },
                {
                    name: "UnableToReleaseSemaphoreError",
                    status: 503,
                    message: "Semaphore adapter failed",
                    error: UnableToReleaseSemaphoreError.create("a", "slot-1"),
                },
                {
                    name: "UnableToForceReleaseAllSemaphoreError",
                    status: 503,
                    message: "Semaphore adapter failed",
                    error: UnableToForceReleaseAllSemaphoreError.create("a"),
                },
                {
                    name: "UnableToRefreshSemaphoreError",
                    status: 503,
                    message: "Semaphore adapter failed",
                    error: UnableToRefreshSemaphoreError.create("a", "slot-1"),
                },
                {
                    name: "UnableToGetStateSemaphoreError",
                    status: 503,
                    message: "Semaphore adapter failed",
                    error: UnableToGetStateSemaphoreError.create("a"),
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
            test("Should return a generic 500 response when the error is not a semaphore error", async () => {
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
