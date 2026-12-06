import { describe, expect, test } from "vitest";

import { buildTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";

describe(
    "function: buildTestBody",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return undefined when there is no body", () => {
            const headers = new Headers();

            const result: unknown = buildTestBody(headers, undefined);

            expect(result).toBeUndefined();
            expect(headers.has("content-type")).toBe(false);
        });

        test("Should build a JSON body", () => {
            const headers = new Headers();

            const result: unknown = buildTestBody(headers, {
                type: "application/json",
                data: { a: 1 },
            });

            expect(result).toBe('{"a":1}');
            expect(headers.get("content-type")).toBe("application/json");
        });

        test("Should build a URL-encoded body", () => {
            const headers = new Headers();

            const result: unknown = buildTestBody(headers, {
                type: "application/x-www-form-urlencoded",
                data: { a: "1", b: "2" },
            });

            expect(result).toBe("a=1&b=2");
            expect(headers.get("content-type")).toBe(
                "application/x-www-form-urlencoded",
            );
        });

        test("Should build a multipart form data body", () => {
            const headers = new Headers();

            const result: unknown = buildTestBody(headers, {
                type: "multipart/form-data",
                data: { fields: { name: "Ada" } },
            });

            expect(result).toBeInstanceOf(FormData);
            expect((result as FormData).get("name")).toBe("Ada");
            expect(headers.get("content-type")).toBe("multipart/form-data");
        });

        test("Should return custom body data as-is", () => {
            const data = { raw: true };
            const headers = new Headers();

            const result: unknown = buildTestBody(headers, {
                type: "custom",
                data,
            });

            expect(result).toBe(data);
        });
    },
);
