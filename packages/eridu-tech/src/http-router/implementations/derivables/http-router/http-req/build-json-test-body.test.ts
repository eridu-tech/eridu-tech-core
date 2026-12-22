import { describe, expect, test } from "vite-plus/test";

import { buildJsonTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-json-test-body.js";

describe(
    "function: buildJsonTestBody",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should set the JSON content type", () => {
            const headers = new Headers();

            buildJsonTestBody(headers, { type: "application/json", data: {} });

            expect(headers.get("content-type")).toBe("application/json");
        });

        test("Should serialize the data as JSON", () => {
            const headers = new Headers();
            expect(
                buildJsonTestBody(headers, {
                    type: "application/json",
                    data: { a: 1 },
                }),
            ).toBe('{"a":1}');
        });

        test("Should serialize arrays", () => {
            const headers = new Headers();
            expect(
                buildJsonTestBody(headers, {
                    type: "application/json",
                    data: [1, 2, 3],
                }),
            ).toBe("[1,2,3]");
        });

        test("Should serialize null", () => {
            const headers = new Headers();
            expect(
                buildJsonTestBody(headers, {
                    type: "application/json",
                    data: null,
                }),
            ).toBe("null");
        });

        test("Should overwrite an existing content type", () => {
            const headers = new Headers({ "Content-Type": "text/plain" });

            buildJsonTestBody(headers, {
                type: "application/json",
                data: null,
            });

            expect(headers.get("content-type")).toBe("application/json");
        });
    },
);
