import { describe, expect, test } from "vitest";

import { buildUrlEncodedTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-url-encoded-test-body.js";

describe(
    "function: buildUrlEncodedTestBody",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should set the URL-encoded content type", () => {
            const headers = new Headers();

            buildUrlEncodedTestBody(headers, {
                type: "application/x-www-form-urlencoded",
                data: {},
            });

            expect(headers.get("content-type")).toBe(
                "application/x-www-form-urlencoded",
            );
        });

        test("Should serialize the fields", () => {
            const headers = new Headers();
            expect(
                buildUrlEncodedTestBody(headers, {
                    type: "application/x-www-form-urlencoded",
                    data: { a: "1", b: "2" },
                }),
            ).toBe("a=1&b=2");
        });

        test("Should skip undefined fields", () => {
            const headers = new Headers();
            expect(
                buildUrlEncodedTestBody(headers, {
                    type: "application/x-www-form-urlencoded",
                    data: { a: "1", b: undefined },
                }),
            ).toBe("a=1");
        });

        test("Should encode special characters", () => {
            const headers = new Headers();
            expect(
                buildUrlEncodedTestBody(headers, {
                    type: "application/x-www-form-urlencoded",
                    data: { q: "a b=c" },
                }),
            ).toBe("q=a+b%3Dc");
        });

        test("Should return an empty string when there are no fields", () => {
            const headers = new Headers();
            expect(
                buildUrlEncodedTestBody(headers, {
                    type: "application/x-www-form-urlencoded",
                    data: {},
                }),
            ).toBe("");
        });

        test("Should overwrite an existing content type", () => {
            const headers = new Headers({ "Content-Type": "text/plain" });

            buildUrlEncodedTestBody(headers, {
                type: "application/x-www-form-urlencoded",
                data: {},
            });

            expect(headers.get("content-type")).toBe(
                "application/x-www-form-urlencoded",
            );
        });
    },
);
