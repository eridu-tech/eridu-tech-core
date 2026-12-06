import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-search-params.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getSearchParams",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createRequest(url = "https://example.com/users"): Request {
            return new Request(url);
        }

        test("Should return an empty record when there are no search parameters", () => {
            expect(getSearchParams(createRequest())).toEqual({});
        });

        test("Should return the raw search parameters when no schema is given", () => {
            const request = createRequest(
                "https://example.com/users?page=1&tag=a&tag=b",
            );
            expect(getSearchParams(request)).toEqual({
                page: "1",
                tag: ["a", "b"],
            });
        });

        test("Should validate and coerce the search parameters with the schema", () => {
            const request = createRequest("https://example.com/users?page=2");
            expect(
                getSearchParams(
                    request,
                    z.object({
                        page: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).toEqual({ page: 2 });
        });

        test("Should strip search parameters rejected by the schema", () => {
            const request = createRequest(
                "https://example.com/users?page=1&extra=2",
            );
            expect(
                getSearchParams(request, z.object({ page: z.string() })),
            ).toEqual({ page: "1" });
        });

        test("Should throw ValidationError when validation fails", () => {
            const request = createRequest("https://example.com/users?page=1");
            expect(() =>
                getSearchParams(request, z.object({ page: z.string().min(5) })),
            ).toThrow(ValidationError);
        });
    },
);
