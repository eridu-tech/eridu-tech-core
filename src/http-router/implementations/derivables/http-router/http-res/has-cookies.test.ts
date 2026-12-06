import { describe, expect, test } from "vitest";

import { hasCookies } from "@/http-router/implementations/derivables/http-router/http-res/has-cookies.js";

describe(
    "function: hasCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createHeaders(
            cookies: Array<string> = [],
            headers: Record<string, string> = {},
        ): Headers {
            const result = new Headers(headers);
            for (const cookie of cookies) {
                result.append("Set-Cookie", cookie);
            }
            return result;
        }

        test("Should return false when there are no cookies", () => {
            expect(hasCookies(createHeaders())).toBe(false);
            expect(hasCookies(createHeaders(), "session")).toBe(false);
        });

        test("Should return true when there is a cookie", () => {
            expect(hasCookies(createHeaders(["session=abc123"]))).toBe(true);
        });

        test("Should return true when a cookie matches the name", () => {
            expect(
                hasCookies(createHeaders(["session=abc123"]), "session"),
            ).toBe(true);
        });

        test("Should return false when no cookie matches the name", () => {
            expect(hasCookies(createHeaders(["session=abc123"]), "token")).toBe(
                false,
            );
        });

        test("Should check every cookie", () => {
            expect(
                hasCookies(
                    createHeaders(["theme=dark", "session=abc123"]),
                    "session",
                ),
            ).toBe(true);
        });

        test("Should ignore headers that are not Set-Cookie", () => {
            expect(
                hasCookies(createHeaders([], { Cookie: "session=abc123" })),
            ).toBe(false);
        });

        test("Should throw TypeError for a malformed cookie when a name is given", () => {
            expect(() =>
                hasCookies(createHeaders(["session"]), "session"),
            ).toThrow(TypeError);
        });

        test("Should not parse cookies when no name is given", () => {
            expect(hasCookies(createHeaders(["session"]))).toBe(true);
        });

        test("Should throw TypeError when the name is not a string", () => {
            expect(() =>
                hasCookies(
                    createHeaders(["session=abc123"]),
                    null as unknown as string,
                ),
            ).toThrow(TypeError);
        });
    },
);
