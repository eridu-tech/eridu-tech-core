/**
 * @module HttpRouter
 */

import { describe, expect, test } from "vitest";

import {
    MultipartParsingError,
    TempFileNotFoundError,
} from "@/http-router/contracts/temp-file-storage-adapter.errors.js";

describe(
    "class: TempFileNotFoundError",
    { tags: ["Contracts", "HttpRouter"] },
    () => {
        test("Should be an instance of TempFileNotFoundError", () => {
            const error = TempFileNotFoundError.create("file-1");

            expect(error).toBeInstanceOf(TempFileNotFoundError);
        });

        test("Should have the error name", () => {
            const error = TempFileNotFoundError.create("file-1");

            expect(error.name).toBe("TempFileNotFoundError");
        });

        test("Should include the temp file name in the message", () => {
            const error = TempFileNotFoundError.create("file-1");

            expect(error.message).toBe('Temp file "file-1" is not found');
        });

        test("Should keep the temp file name", () => {
            const error = TempFileNotFoundError.create("file-1");

            expect(error.fileName).toBe("file-1");
        });

        test("Should keep the cause", () => {
            const cause = new Error("cause");

            const error = TempFileNotFoundError.create("file-1", cause);

            expect(error.cause).toBe(cause);
        });
    },
);

describe(
    "class: MultipartParsingError",
    { tags: ["Contracts", "HttpRouter"] },
    () => {
        test("Should be an instance of MultipartParsingError", () => {
            const error = MultipartParsingError.create();

            expect(error).toBeInstanceOf(MultipartParsingError);
        });

        test("Should have the error name", () => {
            const error = MultipartParsingError.create();

            expect(error.name).toBe("MultipartParsingError");
        });

        test("Should have a generic message", () => {
            const error = MultipartParsingError.create();

            expect(error.message).toBe("Unable to parse multipart request");
        });

        test("Should keep the cause", () => {
            const cause = new Error("cause");

            const error = MultipartParsingError.create(cause);

            expect(error.cause).toBe(cause);
        });
    },
);
