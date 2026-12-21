import { describe, expect, test } from "vite-plus/test";

import { isSetCookieHeader } from "@/http-router/implementations/derivables/http-router/http-res/is-set-cookie-header.js";

describe(
    "function: isSetCookieHeader",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return true for the Set-Cookie header", () => {
            expect(isSetCookieHeader("Set-Cookie")).toBe(true);
        });

        test("Should be case insensitive", () => {
            expect(isSetCookieHeader("set-cookie")).toBe(true);
            expect(isSetCookieHeader("SET-COOKIE")).toBe(true);
        });

        test("Should return false for other headers", () => {
            expect(isSetCookieHeader("Content-Type")).toBe(false);
            expect(isSetCookieHeader("Cookie")).toBe(false);
            expect(isSetCookieHeader("Set-Cookies")).toBe(false);
        });

        test("Should return false for an empty name", () => {
            expect(isSetCookieHeader("")).toBe(false);
        });
    },
);
