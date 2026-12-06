import { describe, expect, test } from "vitest";

import { getRawSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-search-params.js";

describe(
    "function: getRawSearchParams",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no search parameters", () => {
            expect(getRawSearchParams("https://example.com/users")).toEqual({});
        });

        test("Should return a single value as a string", () => {
            expect(
                getRawSearchParams("https://example.com/users?page=1"),
            ).toEqual({ page: "1" });
        });

        test("Should return repeated keys as an array", () => {
            expect(
                getRawSearchParams("https://example.com/users?tag=a&tag=b"),
            ).toEqual({ tag: ["a", "b"] });
        });

        test("Should return multiple distinct keys", () => {
            expect(getRawSearchParams("https://example.com/?a=1&b=2")).toEqual({
                a: "1",
                b: "2",
            });
        });

        test("Should decode encoded values", () => {
            expect(
                getRawSearchParams("https://example.com/?q=a%20b%26c"),
            ).toEqual({ q: "a b&c" });
        });

        test("Should keep empty values", () => {
            expect(getRawSearchParams("https://example.com/?a=")).toEqual({
                a: "",
            });
        });

        test("Should keep keys without a value", () => {
            expect(getRawSearchParams("https://example.com/?a")).toEqual({
                a: "",
            });
        });
    },
);
