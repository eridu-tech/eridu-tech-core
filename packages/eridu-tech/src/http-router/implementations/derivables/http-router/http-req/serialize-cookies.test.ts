import { describe, expect, test } from "vite-plus/test";

import { serializeCookies } from "@/http-router/implementations/derivables/http-router/http-req/serialize-cookies.js";

describe(
    "function: serializeCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty string when there are no cookies", () => {
            expect(serializeCookies({})).toBe("");
        });

        test("Should serialize a single cookie", () => {
            expect(serializeCookies({ session: "abc" })).toBe("session=abc");
        });

        test("Should join multiple cookies with '; '", () => {
            expect(serializeCookies({ a: "1", b: "2" })).toBe("a=1; b=2");
        });

        test("Should skip cookies whose value is undefined", () => {
            expect(serializeCookies({ a: "1", b: undefined })).toBe("a=1");
        });

        test("Should return an empty string when every value is undefined", () => {
            expect(serializeCookies({ a: undefined, b: undefined })).toBe("");
        });

        test("Should keep '=' characters inside values", () => {
            expect(serializeCookies({ token: "a=b=c" })).toBe("token=a=b=c");
        });

        test("Should keep empty values", () => {
            expect(serializeCookies({ a: "" })).toBe("a=");
        });
    },
);
