/**
 * @module HttpRouter
 */

import { describe, expect, test } from "vitest";

import {
    IndexOutOfBoundFileHttpError,
    NotFoundFileHttpError,
    ValidationFileHttpError,
} from "@/http-router/contracts/http.errors.js";

describe(
    "class: IndexOutOfBoundFileHttpError",
    { tags: ["Contracts", "HttpRouter"] },
    () => {
        test("Should be an instance of IndexOutOfBoundFileHttpError", () => {
            const error = IndexOutOfBoundFileHttpError.create("docs", 2);

            expect(error).toBeInstanceOf(IndexOutOfBoundFileHttpError);
            expect(error.name).toBe("IndexOutOfBoundFileHttpError");
        });

        test("Should include the field name and index in the message", () => {
            const error = IndexOutOfBoundFileHttpError.create("docs", 2);

            expect(error.message).toBe(
                'No file exists at index 2 for field "docs".',
            );
        });

        test("Should keep the field name and index", () => {
            const error = IndexOutOfBoundFileHttpError.create("docs", 2);

            expect(error.fieldName).toBe("docs");
            expect(error.index).toBe(2);
        });

        test("Should keep the cause", () => {
            const cause = new Error("cause");

            const error = IndexOutOfBoundFileHttpError.create("docs", 2, cause);

            expect(error.cause).toBe(cause);
        });
    },
);

describe(
    "class: NotFoundFileHttpError",
    { tags: ["Contracts", "HttpRouter"] },
    () => {
        test("Should be an instance of NotFoundFileHttpError", () => {
            const error = NotFoundFileHttpError.create("docs");

            expect(error).toBeInstanceOf(NotFoundFileHttpError);
            expect(error.name).toBe("NotFoundFileHttpError");
        });

        test("Should include the field name in the message", () => {
            const error = NotFoundFileHttpError.create("docs");

            expect(error.message).toBe('File field "docs" is not found.');
        });

        test("Should keep the field name", () => {
            const error = NotFoundFileHttpError.create("docs");

            expect(error.fieldName).toBe("docs");
        });

        test("Should keep the cause", () => {
            const cause = new Error("cause");

            const error = NotFoundFileHttpError.create("docs", cause);

            expect(error.cause).toBe(cause);
        });
    },
);

describe(
    "class: ValidationFileHttpError",
    { tags: ["Contracts", "HttpRouter"] },
    () => {
        test("Should be an instance of ValidationFileHttpError", () => {
            const error = ValidationFileHttpError.create({
                docs: "Too large",
            });

            expect(error).toBeInstanceOf(ValidationFileHttpError);
            expect(error.name).toBe("ValidationFileHttpError");
        });

        test("Should have a generic message", () => {
            const error = ValidationFileHttpError.create({
                docs: "Too large",
            });

            expect(error.message).toBe("A file validation error occurred:");
        });

        test("Should keep the results", () => {
            const results = { docs: "Too large", avatar: "Wrong type" };

            const error = ValidationFileHttpError.create(results);

            expect(error.results).toEqual(results);
        });

        test("Should keep the cause", () => {
            const cause = new Error("cause");

            const error = ValidationFileHttpError.create(
                { docs: "Too large" },
                cause,
            );

            expect(error.cause).toBe(cause);
        });
    },
);
