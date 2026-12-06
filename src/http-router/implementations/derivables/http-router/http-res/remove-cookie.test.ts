import { describe, expect, test } from "vitest";

import { removeCookie } from "@/http-router/implementations/derivables/http-router/http-res/remove-cookie.js";

describe(
    "function: removeCookie",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createHeaders(cookies: Array<string> = []): Headers {
            const headers = new Headers({ "X-Custom": "value" });
            for (const cookie of cookies) {
                headers.append("Set-Cookie", cookie);
            }
            return headers;
        }

        test("Should append a removal cookie when the cookie is absent", () => {
            const headers = createHeaders();

            removeCookie(headers, "session");

            const cookies = headers.getSetCookie();
            expect(cookies).toHaveLength(1);
            expect(cookies[0]).toContain("session=");
            expect(cookies[0]).toContain("Max-Age=0");
        });

        test("Should replace the matching cookie", () => {
            const headers = createHeaders(["session=old"]);

            removeCookie(headers, "session");

            const cookies = headers.getSetCookie();
            expect(cookies).toHaveLength(1);
            expect(cookies[0]).toContain("session=");
            expect(cookies[0]).toContain("Max-Age=0");
            expect(cookies[0]).not.toContain("old");
        });

        test("Should keep the other cookies", () => {
            const headers = createHeaders(["session=old", "theme=dark"]);

            removeCookie(headers, "session");

            const cookies = headers.getSetCookie();
            expect(cookies).toHaveLength(2);
            expect(cookies).toContain("theme=dark");
        });

        test("Should keep other headers", () => {
            const headers = createHeaders(["session=old"]);

            removeCookie(headers, "session");

            expect(headers.get("x-custom")).toBe("value");
        });

        test("Should serialize the provided scope", () => {
            const headers = createHeaders();

            removeCookie(headers, "session", {
                path: "/api",
                domain: "example.com",
                secure: true,
            });

            const cookie = headers.getSetCookie()[0] ?? "";
            expect(cookie).toContain("Domain=example.com");
            expect(cookie).toContain("Path=/api");
            expect(cookie).toContain("Secure");
        });

        test("Should throw TypeError when the name is not a string", () => {
            const headers = createHeaders();

            expect(() => {
                removeCookie(headers, null as unknown as string);
            }).toThrow(TypeError);
        });
    },
);
