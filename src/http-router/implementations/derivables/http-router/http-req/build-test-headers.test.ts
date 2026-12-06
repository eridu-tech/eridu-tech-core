import { describe, expect, test } from "vitest";

import { buildTestHeaders } from "@/http-router/implementations/derivables/http-router/http-req/build-test-headers.js";

describe(
    "function: buildTestHeaders",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should build headers from the given record", () => {
            const headers = buildTestHeaders({ "X-Test": "1" }, {});
            expect(headers.get("x-test")).toBe("1");
        });

        test("Should skip undefined header values", () => {
            const headers = buildTestHeaders(
                { "X-A": "1", "X-B": undefined },
                {},
            );

            expect(headers.get("x-a")).toBe("1");
            expect(headers.has("x-b")).toBe(false);
        });

        test("Should set the Cookie header from the given cookies", () => {
            const headers = buildTestHeaders({}, { session: "abc" });
            expect(headers.get("cookie")).toBe("session=abc");
        });

        test("Should keep cookies already present in the headers", () => {
            const headers = buildTestHeaders({ Cookie: "a=1; b=2" }, {});
            expect(headers.get("cookie")).toBe("a=1; b=2");
        });

        test("Should let the cookies argument override header cookies", () => {
            const headers = buildTestHeaders(
                { Cookie: "a=1; b=2" },
                { b: "3", c: "4" },
            );
            expect(headers.get("cookie")).toBe("a=1; b=3; c=4");
        });

        test("Should set an empty Cookie header when there are no cookies", () => {
            const headers = buildTestHeaders({}, {});
            expect(headers.get("cookie")).toBe("");
        });
    },
);
