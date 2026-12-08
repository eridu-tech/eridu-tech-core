import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getParams } from "@/http-router/implementations/derivables/http-router/http-req/get-params.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getParams",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no params", () => {
            expect(getParams({})).toEqual({});
        });

        test("Should return the raw params when no schema is given", () => {
            expect(getParams({ id: "42" })).toEqual({ id: "42" });
        });

        test("Should validate the params with the schema", () => {
            expect(
                getParams({ id: "42" }, z.object({ id: z.string() })),
            ).toEqual({ id: "42" });
        });

        test("Should coerce params with the schema", () => {
            expect(
                getParams(
                    { id: "42" },
                    z.object({ id: z.string().transform((v) => Number(v)) }),
                ),
            ).toEqual({ id: 42 });
        });

        test("Should strip params rejected by the schema", () => {
            expect(
                getParams(
                    { id: "42", extra: "x" },
                    z.object({ id: z.string() }),
                ),
            ).toEqual({ id: "42" });
        });

        test("Should throw ValidationError when validation fails", () => {
            expect(() =>
                getParams({ id: "1" }, z.object({ id: z.string().min(5) })),
            ).toThrow(ValidationError);
        });
    },
);
