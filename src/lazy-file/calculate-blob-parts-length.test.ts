/**
 * @module LazyFile
 */

import { describe, expect, test } from "vitest";

import { calculateBlobPartsLength } from "@/lazy-file/calculate-blob-parts-length.js";

describe(
    "function: calculateBlobPartsLength",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        test("Should return 0 for empty content", () => {
            expect(calculateBlobPartsLength([])).toBe(0);
        });

        test("Should count the UTF-8 byte length of string parts", () => {
            expect(calculateBlobPartsLength(["héllo"])).toBe(6);
        });

        test("Should count the size of Blob parts", () => {
            expect(calculateBlobPartsLength([new Blob(["hello"])])).toBe(5);
        });

        test("Should count the byte length of ArrayBuffer parts", () => {
            const buffer = new Uint8Array([0x01, 0x02, 0x03]).buffer;

            expect(calculateBlobPartsLength([buffer])).toBe(3);
        });

        test("Should count only the viewed range of ArrayBufferView parts", () => {
            const view = new Uint8Array([
                0x09, 0x01, 0x02, 0x03, 0x09,
            ]).subarray(1, 4);

            expect(calculateBlobPartsLength([view])).toBe(3);
        });

        test("Should count only the viewed range of DataView parts", () => {
            const buffer = new Uint8Array([0x09, 0x01, 0x02, 0x03, 0x09])
                .buffer;
            const view = new DataView(buffer, 1, 3);

            expect(calculateBlobPartsLength([view])).toBe(3);
        });

        test("Should sum the byte lengths of mixed parts", () => {
            const buffer = new Uint8Array([0x04, 0x05]).buffer;

            const result = calculateBlobPartsLength([
                "a",
                new Blob(["bc"]),
                buffer,
                new Uint8Array([0x64, 0x65, 0x66]),
            ]);

            expect(result).toBe(1 + 2 + 2 + 3);
        });
    },
);
