/**
 * @module TimeSpan
 */

import { describe, expect, test } from "vitest";

import { TO_MILLISECONDS } from "@/time-span/contracts/_module-exports.js";
import { isTimeSpan } from "@/time-span/implementations/is-time-span.js";
import { TimeSpan } from "@/time-span/implementations/time-span.js";

describe(
    "function: isTimeSpan",
    { tags: ["Memory", "Implementations", "TimeSpan"] },
    () => {
        test("Should return true for a TimeSpan instance", () => {
            expect(isTimeSpan(TimeSpan.fromSeconds(1))).toBe(true);
        });

        test("Should return true for any object implementing ITimeSpan", () => {
            expect(
                isTimeSpan({
                    [TO_MILLISECONDS]: () => 1_000,
                }),
            ).toBe(true);
        });

        test("Should return false for null and undefined", () => {
            expect(isTimeSpan(null)).toBe(false);
            expect(isTimeSpan(undefined)).toBe(false);
        });

        test("Should return false for primitives", () => {
            expect(isTimeSpan(1_000)).toBe(false);
            expect(isTimeSpan("1s")).toBe(false);
            expect(isTimeSpan(true)).toBe(false);
        });

        test("Should return false for objects without TO_MILLISECONDS", () => {
            expect(isTimeSpan({})).toBe(false);
            expect(isTimeSpan({ milliseconds: 1_000 })).toBe(false);
        });

        test("Should return false when TO_MILLISECONDS is not a function", () => {
            expect(
                isTimeSpan({
                    [TO_MILLISECONDS]: 1_000,
                }),
            ).toBe(false);
        });
    },
);
