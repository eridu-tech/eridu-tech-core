/**
 * @module FileSize
 */

import { describe, expect, test } from "vitest";

import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";
import { FileSize } from "@/file-size/implementations/file-size.js";
import { isFileSize } from "@/file-size/implementations/is-file-size.js";

describe(
    "function: isFileSize",
    { tags: ["Memory", "Implementations", "FileSize"] },
    () => {
        test("Should return true for a FileSize instance", () => {
            expect(isFileSize(FileSize.fromBytes(1_000))).toBe(true);
        });

        test("Should return true for any object implementing IFileSize", () => {
            expect(
                isFileSize({
                    [TO_BYTES]: () => 1_000,
                }),
            ).toBe(true);
        });

        test("Should return false for null and undefined", () => {
            expect(isFileSize(null)).toBe(false);
            expect(isFileSize(undefined)).toBe(false);
        });

        test("Should return false for primitives", () => {
            expect(isFileSize(1_000)).toBe(false);
            expect(isFileSize("1KB")).toBe(false);
            expect(isFileSize(true)).toBe(false);
        });

        test("Should return false for objects without TO_BYTES", () => {
            expect(isFileSize({})).toBe(false);
            expect(isFileSize({ bytes: 1_000 })).toBe(false);
        });

        test("Should return false when TO_BYTES is not a function", () => {
            expect(
                isFileSize({
                    [TO_BYTES]: 1_000,
                }),
            ).toBe(false);
        });
    },
);
