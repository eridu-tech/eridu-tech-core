import { describe, expect, test, vi } from "vitest";
import { z } from "zod";

import { cacheToken } from "@/cache/contracts/_module-exports.js";
import { validateCacheToken } from "@/cache/implementations/derivables/cache/validate-cache-token.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: validateCacheToken",
    { tags: ["Derivables", "Implementations", "Cache"] },
    () => {
        test("Should return the value unchanged when given a string key", () => {
            const value = { name: "value" };

            expect(validateCacheToken("myKey", value)).toBe(value);
        });
        test("Should return the value unchanged when the CacheToken has no schema", () => {
            const value = { name: "value" };

            expect(validateCacheToken(cacheToken("myKey"), value)).toBe(value);
        });
        test("Should validate the value and return the schema output when the CacheToken has a schema", () => {
            const schema = z.string().transform((value) => value.toUpperCase());
            const validateSpy = vi.spyOn(schema["~standard"], "validate");

            expect(
                validateCacheToken(cacheToken("myKey", { schema }), "value"),
            ).toBe("VALUE");
            expect(validateSpy).toHaveBeenCalledExactlyOnceWith("value");
        });
        test("Should throw ValidationError when the schema rejects the value", () => {
            const schema = z.string().min(5);

            expect(() =>
                validateCacheToken(cacheToken("myKey", { schema }), "abc"),
            ).toThrow(ValidationError);
        });
        test("Should return null without validating when the value is null", () => {
            const schema = z.string().nullable();
            const validateSpy = vi.spyOn(schema["~standard"], "validate");

            expect(
                validateCacheToken(cacheToken("myKey", { schema }), null),
            ).toBeNull();
            expect(validateSpy).not.toHaveBeenCalled();
        });
    },
);
