import { beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    defaultHttpRouterAdapter,
    HttpRes,
    HttpRouter,
} from "@/http-router/implementations/derivables/_module-exports.js";
import {
    BlockedRateLimiterError,
    UnableToGetStateRateLimiterError,
    UnableToResetRateLimiterError,
    UnableToUpdateStateRateLimiterError,
} from "@/rate-limiter/contracts/_module-exports.js";
import { withHttpRateLimiterError } from "@/rate-limiter/implementations/middlewares/with-http-rate-limiter-error/with-http-rate-limiter-error.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { IHttpRouter } from "@/http-router/contracts/_module-exports.js";
import type { AllRateLimiterErrors } from "@/rate-limiter/contracts/_module-exports.js";

type TestData = {
    name: string;
    status: number;
    message: string;
    error: AllRateLimiterErrors;
};

describe(
    "file: with-http-rate-limiter-error.ts",
    { tags: ["Memory", "Middlewares", "Implementations", "RateLimiter"] },
    () => {
        describe("function: withHttpRateLimiterError", () => {
            let router: IHttpRouter;

            beforeEach(() => {
                router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.use(withHttpRateLimiterError());
            });

            const testCases: Array<TestData> = [
                {
                    name: "BlockedRateLimiterError",
                    status: 429,
                    message: "Too many requests",
                    error: BlockedRateLimiterError.create(
                        {
                            limit: 5,
                            totalAttempts: 7,
                            exceedAttempts: 2,
                            retryAfter: TimeSpan.fromSeconds(1),
                        },
                        "a",
                    ),
                },
                {
                    name: "UnableToGetStateRateLimiterError",
                    status: 503,
                    message: "Rate limiter adapter failed",
                    error: UnableToGetStateRateLimiterError.create("a"),
                },
                {
                    name: "UnableToUpdateStateRateLimiterError",
                    status: 503,
                    message: "Rate limiter adapter failed",
                    error: UnableToUpdateStateRateLimiterError.create("a"),
                },
                {
                    name: "UnableToResetRateLimiterError",
                    status: 503,
                    message: "Rate limiter adapter failed",
                    error: UnableToResetRateLimiterError.create("a"),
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
            test("Should set rate limiter headers when the error is blocked", async () => {
                const error = BlockedRateLimiterError.create(
                    {
                        limit: 5,
                        totalAttempts: 12,
                        exceedAttempts: 7,
                        retryAfter: TimeSpan.fromSeconds(2),
                    },
                    "a",
                );
                router.endpoint({
                    url: "/error",
                    method: ["GET"],
                    handler: () => {
                        throw error;
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/error"),
                );

                expect(response.headers.get("RateLimit")).toBe("5");
                expect(response.headers.get("Retry-After")).toBe("2");
            });
            test("Should round the rate limiter durations up to the next second", async () => {
                const error = BlockedRateLimiterError.create(
                    {
                        limit: 5,
                        totalAttempts: 6,
                        exceedAttempts: 1,
                        retryAfter: TimeSpan.fromMilliseconds(1500),
                    },
                    "a",
                );
                router.endpoint({
                    url: "/error",
                    method: ["GET"],
                    handler: () => {
                        throw error;
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/error"),
                );

                expect(response.headers.get("Retry-After")).toBe("2");
            });
            test("Should not set rate limiter headers when the adapter fails", async () => {
                const error = UnableToGetStateRateLimiterError.create("a");
                router.endpoint({
                    url: "/error",
                    method: ["GET"],
                    handler: () => {
                        throw error;
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/error"),
                );

                expect(response.headers.get("RateLimit")).toBeNull();
                expect(response.headers.get("Retry-After")).toBeNull();
            });
            test("Should return a generic 500 response when the error is not a rate limiter error", async () => {
                const error = new Error("generic");
                router.endpoint({
                    url: "/error",
                    method: ["GET"],
                    handler: () => {
                        throw error;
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
