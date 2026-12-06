import { describe, expect, test } from "vitest";

import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { handleErrors } from "@/http-router/implementations/derivables/http-router/http-router/handle-errors.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: handleErrors",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createRequest(): Request {
            return new Request("https://example.com/users");
        }

        test("Should return the downstream response", async () => {
            const response = new Response("ok");

            const result = await handleErrors()(createRequest(), () =>
                Promise.resolve(response),
            );

            expect(result).toBe(response);
        });

        test("Should convert an HttpError into a JSON response", async () => {
            const result = await handleErrors()(createRequest(), () => {
                throw HttpError.create({
                    status: "409",
                    message: "Conflict",
                });
            });

            expect(result.status).toBe(409);
            await expect(result.json()).resolves.toMatchObject({
                name: "HttpError",
                message: "Conflict",
            });
        });

        test("Should convert a ValidationError into a 400 response", async () => {
            const result = await handleErrors()(createRequest(), () => {
                throw ValidationError.create([{ message: "Too small" }]);
            });

            expect(result.status).toBe(400);
            await expect(result.json()).resolves.toMatchObject({
                message: "A validation error occurred:",
            });
        });

        test("Should convert unknown errors into a 500 response", async () => {
            const result = await handleErrors()(createRequest(), () => {
                throw new Error("boom");
            });

            expect(result.status).toBe(500);
            await expect(result.text()).resolves.toBe(
                "Unexpected error occurred",
            );
        });
    },
);
