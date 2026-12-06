import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getCookies } from "@/http-router/implementations/derivables/http-router/http-req/get-cookies.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getCookies",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createRequest(cookieHeader?: string): Request {
            return new Request("https://example.com/users", {
                headers:
                    cookieHeader === undefined ? {} : { Cookie: cookieHeader },
            });
        }

        test("Should return an empty record when there is no Cookie header", () => {
            expect(getCookies(createRequest())).toEqual({});
        });

        test("Should parse a single cookie", () => {
            expect(getCookies(createRequest("session=abc"))).toEqual({
                session: "abc",
            });
        });

        test("Should parse multiple cookies", () => {
            expect(getCookies(createRequest("a=1; b=2"))).toEqual({
                a: "1",
                b: "2",
            });
        });

        test("Should validate the cookies with the schema", () => {
            expect(
                getCookies(
                    createRequest("session=abc"),
                    z.object({ session: z.string() }),
                ),
            ).toEqual({ session: "abc" });
        });

        test("Should coerce cookies with the schema", () => {
            expect(
                getCookies(
                    createRequest("count=2"),
                    z.object({
                        count: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).toEqual({ count: 2 });
        });

        test("Should strip cookies rejected by the schema", () => {
            expect(
                getCookies(
                    createRequest("session=abc; extra=1"),
                    z.object({ session: z.string() }),
                ),
            ).toEqual({ session: "abc" });
        });

        test("Should throw ValidationError when validation fails", () => {
            expect(() =>
                getCookies(
                    createRequest("session=abc"),
                    z.object({ session: z.string().min(10) }),
                ),
            ).toThrow(ValidationError);
        });
    },
);
