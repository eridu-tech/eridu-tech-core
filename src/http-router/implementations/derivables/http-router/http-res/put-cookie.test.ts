import { describe, expect, test } from "vitest";

import { putCookie } from "@/http-router/implementations/derivables/http-router/http-res/put-cookie.js";

describe(
    "function: putCookie",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createHeaders(cookies: Array<string> = []): Headers {
            const headers = new Headers({ "X-Custom": "value" });
            for (const cookie of cookies) {
                headers.append("Set-Cookie", cookie);
            }
            return headers;
        }

        test("Should append a new cookie", () => {
            const headers = createHeaders();

            putCookie(headers, "session", "abc123");

            expect(headers.getSetCookie()).toEqual([
                "session=abc123; SameSite=Lax",
            ]);
        });

        test("Should replace the matching cookie", () => {
            const headers = createHeaders(["session=old"]);

            putCookie(headers, "session", "new");

            const cookies = headers.getSetCookie();
            expect(cookies).toHaveLength(1);
            expect(cookies[0]).toBe("session=new; SameSite=Lax");
        });

        test("Should keep the other cookies", () => {
            const headers = createHeaders(["session=old", "theme=dark"]);

            putCookie(headers, "session", "new");

            const cookies = headers.getSetCookie();
            expect(cookies).toHaveLength(2);
            expect(cookies).toContain("theme=dark");
        });

        test("Should keep other headers", () => {
            const headers = createHeaders(["session=old"]);

            putCookie(headers, "session", "new");

            expect(headers.get("x-custom")).toBe("value");
        });

        test("Should serialize the provided settings", () => {
            const headers = createHeaders();

            putCookie(headers, "session", "abc123", {
                path: "/api",
                httpOnly: true,
                maxAge: 60,
            });

            expect(headers.getSetCookie()).toEqual([
                "session=abc123; Max-Age=60; Path=/api; HttpOnly; SameSite=Lax",
            ]);
        });

        test("Should throw TypeError when the name is not a string", () => {
            const headers = createHeaders();

            expect(() => {
                putCookie(headers, null as unknown as string, "value");
            }).toThrow(TypeError);
        });
    },
);
