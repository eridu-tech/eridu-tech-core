import { describe, expect, test } from "vitest";

import { hasCookies } from "@/http-router/implementations/derivables/http-router/http-res/has-cookies.js";

describe(
    "function: hasCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return false when there are no cookies", () => {
            const headers = new Headers();

            expect(hasCookies(headers)).toBe(false);
            expect(hasCookies(headers, "session")).toBe(false);
        });

        test("Should return true when there is a cookie", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session=abc123");

            expect(hasCookies(headers)).toBe(true);
        });

        test("Should return true when a cookie matches the name", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session=abc123");

            expect(hasCookies(headers, "session")).toBe(true);
        });

        test("Should return false when no cookie matches the name", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session=abc123");

            expect(hasCookies(headers, "token")).toBe(false);
        });

        test("Should check every cookie", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "theme=dark");
            headers.append("Set-Cookie", "session=abc123");

            expect(hasCookies(headers, "session")).toBe(true);
        });

        test("Should ignore headers that are not Set-Cookie", () => {
            const headers = new Headers({ Cookie: "session=abc123" });

            expect(hasCookies(headers)).toBe(false);
        });

        test("Should throw TypeError for a malformed cookie when a name is given", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session");

            expect(() => hasCookies(headers, "session")).toThrow(TypeError);
        });

        test("Should not parse cookies when no name is given", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session");

            expect(hasCookies(headers)).toBe(true);
        });

        test("Should throw TypeError when the name is not a string", () => {
            const headers = new Headers();
            headers.append("Set-Cookie", "session=abc123");

            expect(() =>
                hasCookies(headers, null as unknown as string),
            ).toThrow(TypeError);
        });
    },
);
