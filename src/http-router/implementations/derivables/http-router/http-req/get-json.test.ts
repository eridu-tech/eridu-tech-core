import { describe, expect, test } from "vitest";
import { z } from "zod";

import { getJson } from "@/http-router/implementations/derivables/http-router/http-req/get-json.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: getJson",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createRequest(body: string): Request {
            return new Request("https://example.com/users", {
                method: "POST",
                body,
            });
        }

        test("Should parse the JSON body", async () => {
            const request = createRequest('{"a":1}');
            await expect(getJson(request)).resolves.toEqual({ a: 1 });
        });

        test("Should parse arrays", async () => {
            const request = createRequest("[1,2,3]");
            await expect(getJson(request)).resolves.toEqual([1, 2, 3]);
        });

        test("Should parse null", async () => {
            const request = createRequest("null");
            await expect(getJson(request)).resolves.toBeNull();
        });

        test("Should validate the parsed body with the schema", async () => {
            const request = createRequest('{"name":"Ada"}');
            await expect(
                getJson(request, z.object({ name: z.string() })),
            ).resolves.toEqual({ name: "Ada" });
        });

        test("Should return the transformed value of the schema", async () => {
            const request = createRequest('{"age":"42"}');
            await expect(
                getJson(
                    request,
                    z.object({
                        age: z.string().transform((value) => Number(value)),
                    }),
                ),
            ).resolves.toEqual({ age: 42 });
        });

        test("Should throw ValidationError when validation fails", async () => {
            const schema = z.object({ name: z.string().min(10) });

            await expect(
                getJson(createRequest('{"name":"Ada"}'), schema),
            ).rejects.toBeInstanceOf(ValidationError);
        });

        test("Should include the validation issues in the error", async () => {
            const schema = z.object({ name: z.string().min(10) });

            await expect(
                getJson(createRequest('{"name":"Ada"}'), schema),
            ).rejects.toMatchObject({
                issues: [expect.objectContaining({ path: ["name"] })],
            });
        });

        test("Should propagate invalid JSON errors", async () => {
            const request = createRequest("{not json");
            await expect(getJson(request)).rejects.toThrow(SyntaxError);
        });
    },
);
