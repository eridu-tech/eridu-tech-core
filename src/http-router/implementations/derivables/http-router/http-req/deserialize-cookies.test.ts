import { describe, expect, test } from "vite-plus/test";

import { deserializeCookies } from "@/http-router/implementations/derivables/http-router/http-req/deserialize-cookies.js";

describe(
    "function: deserializeCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when the header is null", () => {
            expect(deserializeCookies(null)).toEqual({});
        });

        test("Should return an empty record when the header is empty", () => {
            expect(deserializeCookies("")).toEqual({});
        });

        test("Should parse a single cookie", () => {
            expect(deserializeCookies("session=abc")).toEqual({
                session: "abc",
            });
        });

        test("Should parse multiple cookies", () => {
            expect(deserializeCookies("a=1; b=2")).toEqual({ a: "1", b: "2" });
        });

        test("Should trim names and values", () => {
            expect(deserializeCookies(" a = 1 ;\tb = 2 ")).toEqual({
                a: "1",
                b: "2",
            });
        });

        test("Should skip empty entries", () => {
            expect(deserializeCookies("a=1;;b=2;")).toEqual({ a: "1", b: "2" });
        });

        test("Should keep '=' characters inside values", () => {
            expect(deserializeCookies("token=a=b")).toEqual({ token: "a=b" });
        });

        test("Should keep empty values", () => {
            expect(deserializeCookies("a=")).toEqual({ a: "" });
        });

        test("Should let the last duplicate cookie win", () => {
            expect(deserializeCookies("a=1; a=2")).toEqual({ a: "2" });
        });

        describe("when an entry has no '=' delimiter", () => {
            test("Should throw a TypeError", () => {
                expect(() => deserializeCookies("a")).toThrow(TypeError);
            });

            test("Should explain that the delimiter is missing", () => {
                expect(() => deserializeCookies("a")).toThrow(
                    "Failed to parse Cookie header: missing '=' delimiter in cookie entry.",
                );
            });
        });
    },
);
