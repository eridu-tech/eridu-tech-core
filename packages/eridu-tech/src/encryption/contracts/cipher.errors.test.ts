import { describe, expect, test } from "vite-plus/test";

import {
    UnableDecryptError,
    UnableEncryptError,
    isCipherError,
} from "@/encryption/contracts/cipher.errors.js";

describe("file: cipher.errors.ts", { tags: ["Memory", "Contracts", "Encryption"] }, () => {
    describe("function: isCipherError", () => {
        test("Should return true when given an UnableEncryptError instance", () => {
            expect(isCipherError(UnableEncryptError.create("boom"))).toBe(true);
        });

        test("Should return true when given an UnableDecryptError instance", () => {
            expect(isCipherError(UnableDecryptError.create("boom"))).toBe(true);
        });

        test("Should return false when given a generic Error instance", () => {
            expect(isCipherError(new Error("generic"))).toBe(false);
        });

        test("Should return false when given a non-error value", () => {
            expect(isCipherError("")).toBe(false);
            expect(isCipherError(null)).toBe(false);
        });
    });
});
