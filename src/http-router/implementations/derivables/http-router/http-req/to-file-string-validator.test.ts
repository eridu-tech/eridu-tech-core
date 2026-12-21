import { describe, expect, test } from "vite-plus/test";

import { toFileStringValidator } from "@/http-router/implementations/derivables/http-router/http-req/to-file-string-validator.js";
import { callInvocable } from "@/utilities/_module-exports.js";

describe(
    "function: toFileStringValidator",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return null when the value matches the expected string", () => {
            const validator = toFileStringValidator("image/png");

            expect(callInvocable(validator, "image/png")).toBeNull();
        });

        test("Should return an error message when the value differs from the expected string", () => {
            const validator = toFileStringValidator("image/png");

            expect(callInvocable(validator, "image/jpeg")).toBe(
                'Expected "image/png" but received "image/jpeg".',
            );
        });

        test("Should return null when the value matches the regular expression", () => {
            const validator = toFileStringValidator(/\.png$/);

            expect(callInvocable(validator, "photo.png")).toBeNull();
        });

        test("Should return an error message when the value does not match the regular expression", () => {
            const validator = toFileStringValidator(/\.png$/);

            expect(callInvocable(validator, "photo.jpg")).toBe(
                'Value "photo.jpg" does not match the pattern /\\.png$/.',
            );
        });

        test("Should keep matching the same global regular expression after a failure", () => {
            const validator = toFileStringValidator(/^ok$/g);

            expect(callInvocable(validator, "no")).toBe(
                'Value "no" does not match the pattern /^ok$/g.',
            );
            expect(callInvocable(validator, "no")).toBe(
                'Value "no" does not match the pattern /^ok$/g.',
            );
            expect(callInvocable(validator, "ok")).toBeNull();
        });

        test("Should return null when the custom validator passes", () => {
            const validator = toFileStringValidator(() => null);

            expect(callInvocable(validator, "anything")).toBeNull();
        });

        test("Should return the message of the custom validator", () => {
            const validator = toFileStringValidator((value) =>
                value === "bad" ? "Invalid value" : null,
            );

            expect(callInvocable(validator, "bad")).toBe("Invalid value");
        });
    },
);
