import { describe, expect, test } from "vite-plus/test";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { isContextToken } from "@/execution-context/implementations/derivables/make-serializable-factory/is-context-token.js";

describe(
    "function: isContextToken",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        test("Should return true for a context token", () => {
            expect(isContextToken(contextToken("name"))).toBe(true);
        });

        test("Should return true for a context token with a schema", () => {
            const token = contextToken<string>("name", {
                schema: {
                    "~standard": {
                        version: 1,
                        vendor: "test",
                        validate: (value) => ({ value: value as string }),
                    },
                },
            });

            expect(isContextToken(token)).toBe(true);
        });

        test("Should return true for a serializable context token", () => {
            expect(
                isContextToken({
                    ...contextToken("name"),
                    serializable: true,
                }),
            ).toBe(true);
        });

        test("Should return false for null and undefined", () => {
            expect(isContextToken(null)).toBe(false);
            expect(isContextToken(undefined)).toBe(false);
        });

        test("Should return false for primitives", () => {
            expect(isContextToken("name")).toBe(false);
            expect(isContextToken(1)).toBe(false);
            expect(isContextToken(true)).toBe(false);
            expect(isContextToken(Symbol("name"))).toBe(false);
        });

        test("Should return false for objects without a symbol contextKey", () => {
            expect(isContextToken({})).toBe(false);
            expect(isContextToken({ contextKey: "name" })).toBe(false);
            expect(isContextToken({ contextKey: 1 })).toBe(false);
        });
    },
);
