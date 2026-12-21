import { describe, expect, test } from "vite-plus/test";

import { buildTestUrl } from "@/http-router/implementations/derivables/http-router/http-req/build-test-url.js";

describe(
    "function: buildTestUrl",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should resolve a relative path against the hostname", () => {
            expect(buildTestUrl("https://test.local", "/users", {})).toBe(
                "https://test.local/users",
            );
        });

        test("Should keep an absolute URL", () => {
            expect(buildTestUrl("https://test.local", "https://other.com/x", {})).toBe(
                "https://other.com/x",
            );
        });

        test("Should append a single search parameter", () => {
            expect(buildTestUrl("https://test.local", "/users", { page: "1" })).toBe(
                "https://test.local/users?page=1",
            );
        });

        test("Should append array values as repeated parameters", () => {
            expect(
                buildTestUrl("https://test.local", "/users", {
                    tag: ["a", "b"],
                }),
            ).toBe("https://test.local/users?tag=a&tag=b");
        });

        test("Should skip undefined search parameters", () => {
            expect(
                buildTestUrl("https://test.local", "/users", {
                    a: undefined,
                    page: "1",
                }),
            ).toBe("https://test.local/users?page=1");
        });

        test("Should not add a query string when there are no search parameters", () => {
            expect(buildTestUrl("https://test.local", "/users", { a: undefined })).toBe(
                "https://test.local/users",
            );
        });

        test("Should encode search parameter values", () => {
            expect(buildTestUrl("https://test.local", "/search", { q: "a b" })).toBe(
                "https://test.local/search?q=a+b",
            );
        });
    },
);
