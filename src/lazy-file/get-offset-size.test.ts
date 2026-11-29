/**
 * @module LazyFile
 */

import { describe, expect, test } from "vitest";

import { getOffsetSize } from "@/lazy-file/get-offset-size.js";

describe(
    "function: getOffsetSize",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        describe("when start is omitted or positive", () => {
            test("Should return the whole size when start and end are omitted", () => {
                expect(getOffsetSize(10, 0, undefined)).toBe(10);
            });

            test("Should return the remaining size when only start is provided", () => {
                expect(getOffsetSize(10, 3, undefined)).toBe(7);
            });

            test("Should exclude end because it is the first byte not included", () => {
                expect(getOffsetSize(10, 2, 5)).toBe(3);
            });

            test("Should return 0 when start equals end", () => {
                expect(getOffsetSize(10, 4, 4)).toBe(0);
            });

            test("Should return the whole size when start is 0 and end equals size", () => {
                expect(getOffsetSize(10, 0, 10)).toBe(10);
            });

            test("Should return 0 when start is at the end of the blob", () => {
                expect(getOffsetSize(10, 10, undefined)).toBe(0);
            });
        });

        describe("when start is negative", () => {
            test("Should treat negative start as an offset from the end", () => {
                expect(getOffsetSize(10, -3, undefined)).toBe(3);
            });

            test("Should treat negative start as an offset from the end when end is provided", () => {
                expect(getOffsetSize(10, -4, 10)).toBe(4);
            });

            test("Should clamp negative start beyond the beginning to 0", () => {
                expect(getOffsetSize(10, -20, undefined)).toBe(10);
            });
        });

        describe("when end is negative", () => {
            test("Should treat negative end as an offset from the end", () => {
                expect(getOffsetSize(10, 0, -3)).toBe(7);
            });

            test("Should clamp negative end beyond the beginning to 0", () => {
                expect(getOffsetSize(10, 0, -20)).toBe(0);
            });

            test("Should support negative start and negative end together", () => {
                expect(getOffsetSize(10, -4, -1)).toBe(3);
            });
        });

        describe("when start or end is larger than the size", () => {
            test("Should return 0 when start is larger than the size", () => {
                expect(getOffsetSize(10, 20, undefined)).toBe(0);
            });

            test("Should return 0 when start is larger than the size and end is provided", () => {
                expect(getOffsetSize(10, 20, 30)).toBe(0);
            });

            test("Should clamp end to the size", () => {
                expect(getOffsetSize(10, 2, 30)).toBe(8);
            });
        });

        test("Should return 0 when end is smaller than start", () => {
            expect(getOffsetSize(10, 6, 2)).toBe(0);
        });

        test("Should return 0 for an empty blob", () => {
            expect(getOffsetSize(0, 0, undefined)).toBe(0);
        });

        test("Should return 0 when slicing an empty blob from the end", () => {
            expect(getOffsetSize(0, -1, undefined)).toBe(0);
        });
    },
);
