import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-search-params.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getSearchParams",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no search parameters", () => {
            expect(getSearchParams("https://example.com/users")).toEqual({});
        });

        test("Should return the raw search parameters when no schema is given", () => {
            expect(
                getSearchParams("https://example.com/users?page=1&tag=a&tag=b"),
            ).toEqual({
                page: "1",
                tag: ["a", "b"],
            });
        });

        test("Should validate and coerce the search parameters with the schema", () => {
            expect(
                getSearchParams(
                    "https://example.com/users?page=2",
                    z.object({
                        page: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).toEqual({ page: 2 });
        });

        test("Should strip search parameters rejected by the schema", () => {
            expect(
                getSearchParams(
                    "https://example.com/users?page=1&extra=2",
                    z.object({ page: z.string() }),
                ),
            ).toEqual({ page: "1" });
        });

        test("Should throw ValidationError when validation fails", () => {
            expect(() =>
                getSearchParams(
                    "https://example.com/users?page=1",
                    z.object({ page: z.string().min(5) }),
                ),
            ).toThrow(ValidationError);
        });
    },
);
