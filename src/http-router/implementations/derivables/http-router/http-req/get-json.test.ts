import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getJson } from "@/http-router/implementations/derivables/http-router/http-req/get-json.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getJson",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return the data as-is when no schema is given", async () => {
            const data = { a: 1 };
            await expect(getJson(data)).resolves.toBe(data);
        });

        test("Should return arrays as-is", async () => {
            await expect(getJson([1, 2, 3])).resolves.toEqual([1, 2, 3]);
        });

        test("Should return null as-is", async () => {
            await expect(getJson(null)).resolves.toBeNull();
        });

        test("Should validate the data with the schema", async () => {
            await expect(
                getJson({ name: "Ada" }, z.object({ name: z.string() })),
            ).resolves.toEqual({ name: "Ada" });
        });

        test("Should return the transformed value of the schema", async () => {
            await expect(
                getJson(
                    { age: "42" },
                    z.object({
                        age: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).resolves.toEqual({ age: 42 });
        });

        test("Should strip keys rejected by the schema", async () => {
            await expect(
                getJson(
                    { name: "Ada", extra: "x" },
                    z.object({ name: z.string() }),
                ),
            ).resolves.toEqual({ name: "Ada" });
        });

        test("Should throw ValidationError when validation fails", async () => {
            await expect(
                getJson(
                    { name: "Ada" },
                    z.object({ name: z.string().min(10) }),
                ),
            ).rejects.toBeInstanceOf(ValidationError);
        });

        test("Should include the validation issues in the error", async () => {
            await expect(
                getJson(
                    { name: "Ada" },
                    z.object({ name: z.string().min(10) }),
                ),
            ).rejects.toMatchObject({
                issues: [expect.objectContaining({ path: ["name"] })],
            });
        });
    },
);
