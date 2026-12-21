import { beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    InvalidKeyFileError,
    KeyNotFoundFileError,
    UnableToCopyFileError,
    UnableToExistsFileError,
    UnableToGetBytesFileError,
    UnableToGetMetaDataFileError,
    UnableToGetPublicUrlFileError,
    UnableToGetSignedDownloadUrlFileError,
    UnableToGetSignedUploadUrlFileError,
    UnableToGetStreamFileError,
    UnableToMoveFileError,
    UnableToPutFileError,
    UnableToPutStreamFileError,
    UnableToRemoveByPrefixFileError,
    UnableToRemoveManyFileError,
} from "@/file-storage/contracts/_module-exports.js";
import { withHttpFileStorageError } from "@/file-storage/implementations/middlewares/with-http-file-storage-error/with-http-file-storage-error.js";
import {
    defaultHttpRouterAdapter,
    HttpRes,
    HttpRouter,
} from "@/http-router/implementations/derivables/_module-exports.js";

import type { AllFileErrors } from "@/file-storage/contracts/_module-exports.js";
import type { IHttpRouter } from "@/http-router/contracts/_module-exports.js";

type TestData = {
    name: string;
    status: number;
    message: string;
    error: AllFileErrors;
};

describe(
    "file: with-http-file-storage-error.ts",
    { tags: ["Memory", "Middlewares", "Implementations", "FileStorage"] },
    () => {
        describe("function: withHttpFileStorageError", () => {
            let router: IHttpRouter;

            beforeEach(() => {
                router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.use(withHttpFileStorageError());
            });
            const testCases: Array<TestData> = [
                {
                    name: "InvalidKeyFileError",
                    status: 400,
                    message: "File key is invalid",
                    error: InvalidKeyFileError.create("a", "invalid key"),
                },
                {
                    name: "KeyNotFoundFileError",
                    status: 404,
                    message: "File not found",
                    error: KeyNotFoundFileError.create("a"),
                },
                {
                    name: "UnableToGetPublicUrlFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetPublicUrlFileError.create("a"),
                },
                {
                    name: "UnableToGetSignedDownloadUrlFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetSignedDownloadUrlFileError.create("a"),
                },
                {
                    name: "UnableToGetSignedUploadUrlFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetSignedUploadUrlFileError.create("a"),
                },
                {
                    name: "UnableToExistsFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToExistsFileError.create("a"),
                },
                {
                    name: "UnableToGetStreamFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetStreamFileError.create("a"),
                },
                {
                    name: "UnableToGetBytesFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetBytesFileError.create("a"),
                },
                {
                    name: "UnableToGetMetaDataFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToGetMetaDataFileError.create("a"),
                },
                {
                    name: "UnableToPutFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToPutFileError.create("a"),
                },
                {
                    name: "UnableToPutStreamFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToPutStreamFileError.create("a"),
                },
                {
                    name: "UnableToCopyFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToCopyFileError.create("source-1", "dest-1"),
                },
                {
                    name: "UnableToMoveFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToMoveFileError.create("source-1", "dest-1"),
                },
                {
                    name: "UnableToRemoveManyFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToRemoveManyFileError.create(["a", "b"]),
                },
                {
                    name: "UnableToRemoveByPrefixFileError",
                    status: 503,
                    message: "File storage adapter failed",
                    error: UnableToRemoveByPrefixFileError.create("prefix-1"),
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
            test("Should return a generic 500 response when the error is not a file error", async () => {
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
