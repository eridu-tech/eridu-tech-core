import { describe, expect, test } from "vitest";

import { withoutCookies } from "@/http-router/implementations/derivables/http-router/http-res/without-cookies.js";

describe(
    "function: withoutCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createHeaders(cookies: Array<string> = []): Headers {
            const headers = new Headers({ "X-Custom": "value" });
            for (const cookie of cookies) {
                headers.append("Set-Cookie", cookie);
            }
            return headers;
        }

        test("Should remove all cookies when no name is given", () => {
            const headers = createHeaders(["session=abc123", "theme=dark"]);

            withoutCookies(headers);

            expect(headers.getSetCookie()).toEqual([]);
        });

        test("Should keep other headers", () => {
            const headers = createHeaders(["session=abc123"]);

            withoutCookies(headers);

            expect(headers.get("x-custom")).toBe("value");
        });

        test("Should do nothing when there are no cookies", () => {
            const headers = createHeaders();

            withoutCookies(headers);

            expect(headers.getSetCookie()).toEqual([]);
        });

        test("Should remove only the cookies with the given name", () => {
            const headers = createHeaders(["session=abc123", "theme=dark"]);

            withoutCookies(headers, "session");

            expect(headers.getSetCookie()).toEqual(["theme=dark"]);
        });

        test("Should keep every cookie when the name does not match", () => {
            const headers = createHeaders(["session=abc123", "theme=dark"]);

            withoutCookies(headers, "token");

            expect(headers.getSetCookie()).toEqual([
                "session=abc123",
                "theme=dark",
            ]);
        });

        test("Should throw TypeError when the name is not a string", () => {
            const headers = createHeaders(["session=abc123"]);

            expect(() => {
                withoutCookies(headers, null as unknown as string);
            }).toThrow(TypeError);
        });
    },
);
