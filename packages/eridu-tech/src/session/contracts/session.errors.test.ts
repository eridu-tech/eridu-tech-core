import { describe, expect, test } from "vite-plus/test";

import {
    KeyNotFoundSessionError,
    SessionNotFoundError,
    isSessionError,
} from "@/session/contracts/session.errors.js";

describe("file: session.errors.ts", { tags: ["Memory", "Contracts", "Session"] }, () => {
    describe("function: isSessionError", () => {
        test("Should return true when given a KeyNotFoundSessionError instance", () => {
            expect(isSessionError(KeyNotFoundSessionError.create("boom"))).toBe(true);
        });

        test("Should return true when given a SessionNotFoundError instance", () => {
            expect(isSessionError(SessionNotFoundError.create("session-id"))).toBe(true);
        });

        test("Should return false when given a generic Error instance", () => {
            expect(isSessionError(new Error("generic"))).toBe(false);
        });

        test("Should return false when given a non-error value", () => {
            expect(isSessionError("")).toBe(false);
            expect(isSessionError(null)).toBe(false);
        });
    });
});
