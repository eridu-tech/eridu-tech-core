import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getFields } from "@/http-router/implementations/derivables/http-router/http-req/get-fields.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getFields",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no fields", () => {
            expect(getFields(new FormData())).toEqual({});
        });

        test("Should return the raw fields when no schema is given", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getFields(formData)).toEqual({ name: "Ada" });
        });

        test("Should drop uploaded files when no schema is given", () => {
            const formData = new FormData();
            formData.set("name", "Ada");
            formData.set("doc", new File(["hello"], "hello.txt"));

            expect(getFields(formData)).toEqual({ name: "Ada", doc: [] });
        });

        test("Should validate the fields with the schema", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getFields(formData, z.object({ name: z.string() }))).toEqual(
                { name: "Ada" },
            );
        });

        test("Should coerce the fields with the schema", () => {
            const formData = new FormData();
            formData.set("age", "42");

            expect(
                getFields(
                    formData,
                    z.object({
                        age: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).toEqual({ age: 42 });
        });

        test("Should strip fields rejected by the schema", () => {
            const formData = new FormData();
            formData.set("name", "Ada");
            formData.set("extra", "x");

            expect(getFields(formData, z.object({ name: z.string() }))).toEqual(
                { name: "Ada" },
            );
        });

        test("Should throw ValidationError when validation fails", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(() =>
                getFields(formData, z.object({ name: z.string().min(5) })),
            ).toThrow(ValidationError);
        });
    },
);
