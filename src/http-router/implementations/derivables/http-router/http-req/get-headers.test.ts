import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getHeaders } from "@/http-router/implementations/derivables/http-router/http-req/get-headers.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getHeaders",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no headers", () => {
            expect(getHeaders(new Headers())).toEqual({});
        });

        test("Should return the headers with lowercase names", () => {
            expect(getHeaders(new Headers({ "X-Test": "1" }))).toEqual({
                "x-test": "1",
            });
        });

        test("Should return multiple headers", () => {
            expect(getHeaders(new Headers({ "X-A": "1", "X-B": "2" }))).toEqual(
                { "x-a": "1", "x-b": "2" },
            );
        });

        test("Should validate and coerce the headers with the schema", () => {
            expect(
                getHeaders(
                    new Headers({ "X-Count": "2" }),
                    z.object({
                        "x-count": z
                            .string()
                            .transform((value) => Number(value)),
                    }),
                ),
            ).toEqual({ "x-count": 2 });
        });

        test("Should throw ValidationError when validation fails", () => {
            expect(() =>
                getHeaders(
                    new Headers({ "X-Custom": "no" }),
                    z.object({ "x-custom": z.string().min(10) }),
                ),
            ).toThrow(ValidationError);
        });
    },
);
