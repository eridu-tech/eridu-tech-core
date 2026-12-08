import { describe, expect, test } from "vitest";

import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { validationErrorToHttpError } from "@/http-router/implementations/derivables/http-router/http-router/validation-error-to-http-error.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: validationErrorToHttpError",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return a 400 HttpError", () => {
            const error = validationErrorToHttpError(
                ValidationError.create([{ message: "Too small" }]),
            );

            expect(error).toBeInstanceOf(HttpError);
            expect(error.status).toBe("400");
        });

        test("Should keep the validation message and issues", () => {
            const issues = [{ message: "Too small" }];

            const error = validationErrorToHttpError(
                ValidationError.create(issues),
            );

            expect(error.message).toBe("A validation error occurred:");
            expect(error.details).toEqual(issues);
        });
    },
);
