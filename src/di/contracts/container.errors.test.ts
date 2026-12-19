import { describe, expect, test } from "vitest";

import {
    diToken,
    ForbiddenDepDiError,
    isDiError,
    LateRegistrationDiError,
    ServiceNotFoundDiError,
    ValidationDiError,
} from "@/di/contracts/_module-exports.js";

describe(
    "file: container.errors.ts",
    { tags: ["Memory", "Contracts", "Di"] },
    () => {
        describe("function: isDiError", () => {
            test("Should return true for each DI error class", () => {
                expect(
                    isDiError(
                        ServiceNotFoundDiError.create(diToken("missing")),
                    ),
                ).toBe(true);
                expect(
                    isDiError(
                        LateRegistrationDiError.create("registerFactory"),
                    ),
                ).toBe(true);
                expect(
                    isDiError(ForbiddenDepDiError.create(diToken("forbidden"))),
                ).toBe(true);
                expect(isDiError(ValidationDiError.create("invalid"))).toBe(
                    true,
                );
            });
            test("Should return false when given a generic Error instance", () => {
                expect(isDiError(new Error("generic"))).toBe(false);
            });
            test("Should return false when given a non-error value", () => {
                expect(isDiError("")).toBe(false);
                expect(isDiError(null)).toBe(false);
            });
        });
    },
);
