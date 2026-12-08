import { describe, expect, test } from "vitest";

import { isCookieMatching } from "@/http-router/implementations/derivables/http-router/http-res/is-cookie-matching.js";

describe(
    "function: isCookieMatching",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return true when the names match", () => {
            expect(isCookieMatching("session=abc123", "session")).toBe(true);
        });

        test("Should return false when the names differ", () => {
            expect(isCookieMatching("session=abc123", "token")).toBe(false);
        });

        test("Should ignore cookie attributes", () => {
            expect(
                isCookieMatching("session=abc123; Path=/; HttpOnly", "session"),
            ).toBe(true);
        });

        test("Should trim spaces around the cookie name", () => {
            expect(isCookieMatching(" session =abc123", "session")).toBe(true);
        });

        test("Should keep '=' characters inside the value", () => {
            expect(isCookieMatching("token=a=b=c", "token")).toBe(true);
            expect(isCookieMatching("token=a=b=c", "a")).toBe(false);
        });

        test("Should throw TypeError when the delimiter is missing", () => {
            expect(() => isCookieMatching("session", "session")).toThrow(
                TypeError,
            );
            expect(() => isCookieMatching("session", "session")).toThrow(
                "Invalid Set-Cookie header: missing '=' delimiter.",
            );
        });
    },
);
